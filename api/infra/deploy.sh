#!/usr/bin/env bash
# One-shot deploy. Run from the api directory:  infra/deploy.sh
# Assumes the AWS CLI is configured (`aws sts get-caller-identity` works).
#
# KATHLEEN RUNS THIS, NOT THE DESK. The key goes in by her hand and nothing
# about this site goes live without her word (brief section 10).
#
# Shape, which is the Kurultai's with one simplification:
#
#   page (GitHub Pages) --CORS--> API Gateway -> Lambda -> Anthropic API
#                                      |  \                     ^
#                       SSM SecureString   `--async self-invoke-'
#                       DynamoDB (limits + finished books)
#
# An interview TURN is short and answers inside the request. Only ASSEMBLY
# takes the self-invoke, because one pass over a whole transcript can outrun
# API Gateway's hard 30 second ceiling on a request. Lambda function URLs,
# which have no such ceiling, are blocked account-wide on this account - that
# is settled, not worth re-testing.
set -euo pipefail

REGION="${AWS_REGION:-us-east-1}"
FN="swallowtail-engine"
TABLE="SwallowtailLimits"
PARAM="/scarceswallowtail/anthropic-api-key"
SALT_PARAM="/scarceswallowtail/ip-salt"
ROLE="swallowtail-engine-role"
API="swallowtail-api"
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"

say() { printf "\n\033[1m==> %s\033[0m\n" "$1"; }

say "0/7  the spine, copied from the one canonical file"
# spine.js at the repo root is the source of truth for the page AND the
# engine. It is copied in at bundle time rather than kept in two places, so
# the questions the visitor sees and the questions the model is told about
# cannot drift apart. api/qa/harness.mjs fails if they have.
cp ../spine.js lambda/spine.mjs
echo "copied."

say "1/7  API key -> SSM (encrypted)"
# A NEW DEDICATED KEY FOR THIS SITE. Not the Kurultai's, not flyer-to-fork's.
# Its value is never printed, never pasted into a chat, never committed, and
# never in the client bundle.
if ! aws ssm get-parameter --name "$PARAM" --region "$REGION" >/dev/null 2>&1; then
  read -rsp "Paste the NEW Scarce Swallowtail Anthropic key (hidden), then Enter: " KEY; echo
  aws ssm put-parameter --name "$PARAM" --type SecureString --value "$KEY" \
    --region "$REGION" --description "Scarce Swallowtail engine key" >/dev/null
  unset KEY
  echo "stored."
else
  echo "already present (rotate with: aws ssm put-parameter --name $PARAM --type SecureString --value NEWKEY --overwrite)"
fi
echo "   REMINDER: set a spending limit on this key in the Anthropic console."
echo "   The daily cap in lambda/config.mjs caps BOOKS, not dollars. Only the"
echo "   console limit is a real ceiling."

say "1b/7  IP salt -> SSM (encrypted)"
# The salt that hashes visitor IPs must not live in a repo. Minted once here,
# never printed, read into the function's environment at deploy time.
if ! aws ssm get-parameter --name "$SALT_PARAM" --region "$REGION" >/dev/null 2>&1; then
  aws ssm put-parameter --name "$SALT_PARAM" --type SecureString \
    --value "$(openssl rand -hex 32)" --region "$REGION" \
    --description "Salt for hashing visitor IPs in the rate limiter" >/dev/null
  echo "minted."
else
  echo "already present."
fi
IP_SALT="$(aws ssm get-parameter --name "$SALT_PARAM" --with-decryption --region "$REGION" --query Parameter.Value --output text)"

say "2/7  DynamoDB table for the limits and the finished books"
aws dynamodb describe-table --table-name "$TABLE" --region "$REGION" >/dev/null 2>&1 || {
  aws dynamodb create-table --table-name "$TABLE" --region "$REGION" \
    --attribute-definitions AttributeName=pk,AttributeType=S \
    --key-schema AttributeName=pk,KeyType=HASH \
    --billing-mode PAY_PER_REQUEST >/dev/null
  aws dynamodb wait table-exists --table-name "$TABLE" --region "$REGION"
  # buckets, day counters and finished books all delete themselves
  aws dynamodb update-time-to-live --table-name "$TABLE" --region "$REGION" \
    --time-to-live-specification "Enabled=true,AttributeName=expires" >/dev/null
  echo "created."
}

say "3/7  IAM role, scoped to exactly these three resources"
aws iam get-role --role-name "$ROLE" >/dev/null 2>&1 || {
  aws iam create-role --role-name "$ROLE" --assume-role-policy-document '{
    "Version":"2012-10-17",
    "Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  aws iam attach-role-policy --role-name "$ROLE" \
    --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  sleep 10   # IAM is eventually consistent
}
aws iam put-role-policy --role-name "$ROLE" --policy-name engine-access --policy-document "{
  \"Version\":\"2012-10-17\",
  \"Statement\":[
    {\"Effect\":\"Allow\",\"Action\":[\"ssm:GetParameter\"],
     \"Resource\":[\"arn:aws:ssm:${REGION}:${ACCOUNT}:parameter${PARAM}\",\"arn:aws:ssm:${REGION}:${ACCOUNT}:parameter${SALT_PARAM}\"]},
    {\"Effect\":\"Allow\",\"Action\":[\"dynamodb:GetItem\",\"dynamodb:PutItem\",\"dynamodb:UpdateItem\"],
     \"Resource\":\"arn:aws:dynamodb:${REGION}:${ACCOUNT}:table/${TABLE}\"},
    {\"Effect\":\"Allow\",\"Action\":[\"lambda:InvokeFunction\"],
     \"Resource\":\"arn:aws:lambda:${REGION}:${ACCOUNT}:function:${FN}\"}
  ]}"

say "4/7  bundle"
# TypeScript sources and declarations are not used at runtime. Dropping them
# roughly halves the bundle, and it also removes the SDK's own prose about
# token formats, which is what made the key check below cry wolf.
( cd lambda && npm install --omit=dev --silent && rm -f ../function.zip && \
  zip -qr ../function.zip . \
    -x 'node_modules/.package-lock.json' \
    -x '*/src/*' -x '*.d.ts' -x '*.d.mts' -x '*.d.cts' -x '*.ts.map' -x '*.md' )

say "4b/7  the key is not in the bundle"
# Section 11 check 9, run at the one moment it actually matters: after the zip
# is built and before it is uploaded. A grep of the repo cannot see what npm
# dragged in.
# An Anthropic key is sk-ant- followed by about a hundred characters. The
# bare prefix is NOT enough to match on: the SDK's own docs contain the string
# "sk-ant-req-..." describing a session token format, and an over-broad check
# that fires on every deploy is a check nobody reads.
if unzip -p function.zip 2>/dev/null | LC_ALL=C grep -qaE 'sk-ant-[A-Za-z0-9_-]{24,}'; then
  echo "REFUSING TO DEPLOY: something that looks like an API key is in the bundle."
  rm -f function.zip
  exit 1
fi
echo "clean."

say "5/7  function"
if aws lambda get-function --function-name "$FN" --region "$REGION" >/dev/null 2>&1; then
  aws lambda update-function-code --function-name "$FN" --zip-file fileb://function.zip \
    --region "$REGION" >/dev/null
else
  aws lambda create-function --function-name "$FN" --region "$REGION" \
    --runtime nodejs22.x --handler index.handler \
    --role "arn:aws:iam::${ACCOUNT}:role/${ROLE}" \
    --zip-file fileb://function.zip --timeout 600 --memory-size 1024 \
    --environment "Variables={SELF_FUNCTION=${FN},IP_SALT=${IP_SALT}}" >/dev/null
  aws lambda put-function-concurrency --function-name "$FN" \
    --reserved-concurrent-executions 5 --region "$REGION" >/dev/null 2>&1 \
    || echo "   (skipped: account concurrency limit already caps the blast radius)"
fi
aws lambda wait function-updated --function-name "$FN" --region "$REGION"
aws lambda update-function-configuration --function-name "$FN" --region "$REGION" \
  --timeout 600 --environment "Variables={SELF_FUNCTION=${FN},IP_SALT=${IP_SALT}}" >/dev/null
aws lambda wait function-updated --function-name "$FN" --region "$REGION"

# Lambda retries a failed ASYNC invocation twice by default. The worker's own
# try/catch handles its errors, but a timeout or an out-of-memory kill escapes
# it, and the assembly then reruns up to twice more without passing the cap.
aws lambda put-function-event-invoke-config --function-name "$FN" --region "$REGION" \
  --maximum-retry-attempts 0 >/dev/null 2>&1 && echo "   async retries set to 0" \
  || echo "   (could not set async retry config; check it by hand)"

say "6/7  HTTP API"
APIID="$(aws apigatewayv2 get-apis --region "$REGION" \
  --query "Items[?Name=='${API}'].ApiId | [0]" --output text)"
if [ "$APIID" = "None" ] || [ -z "$APIID" ]; then
  APIID="$(aws apigatewayv2 create-api --region "$REGION" --name "$API" \
    --protocol-type HTTP --target "arn:aws:lambda:${REGION}:${ACCOUNT}:function:${FN}" \
    --query ApiId --output text)"
  DEF="$(aws apigatewayv2 get-routes --api-id "$APIID" --region "$REGION" \
    --query "Items[?RouteKey=='\$default'].RouteId | [0]" --output text)"
  [ "$DEF" != "None" ] && aws apigatewayv2 delete-route --api-id "$APIID" \
    --region "$REGION" --route-id "$DEF" >/dev/null || true
  echo "created $APIID."
else
  echo "already present ($APIID)."
fi

# Asks what exists and adds only what is missing, so it is safe to run on a
# fresh account and on a live one.
say "6b/7  routes"
INTEG="$(aws apigatewayv2 get-integrations --api-id "$APIID" --region "$REGION" \
  --query 'Items[0].IntegrationId' --output text)"
for R in 'POST /turn' 'OPTIONS /turn' \
         'POST /assemble' 'OPTIONS /assemble' \
         'GET /book' 'OPTIONS /book' \
         'GET /health'; do
  HAVE="$(aws apigatewayv2 get-routes --api-id "$APIID" --region "$REGION" \
    --query "Items[?RouteKey=='$R'].RouteId | [0]" --output text)"
  if [ "$HAVE" = "None" ] || [ -z "$HAVE" ]; then
    aws apigatewayv2 create-route --api-id "$APIID" --region "$REGION" \
      --route-key "$R" --target "integrations/${INTEG}" >/dev/null
    echo "   + $R"
  else
    echo "   = $R"
  fi
done

# The invoke permission is scoped per route path, so each one needs its own.
# Allowed to fail: re-adding an existing statement id is an error.
for P in turn assemble book health; do
  aws lambda add-permission --function-name "$FN" --region "$REGION" \
    --statement-id "apigw-invoke-${P}" --action lambda:InvokeFunction \
    --principal apigateway.amazonaws.com \
    --source-arn "arn:aws:execute-api:${REGION}:${ACCOUNT}:${APIID}/*/*/${P}" >/dev/null 2>&1 \
    && echo "   + invoke permission for /${P}" || echo "   = invoke permission for /${P}"
done

ENDPOINT="$(aws apigatewayv2 get-api --api-id "$APIID" --region "$REGION" \
  --query ApiEndpoint --output text)"
rm -f function.zip

say "7/7  done"
echo "$ENDPOINT" > .endpoint
echo "Endpoint: $ENDPOINT"
echo
echo "Put that into window.SWALLOWTAIL_API in config.js at the project root."
echo "Until you do, the site runs offline: the interview still works end to end"
echo "and files every answer as written, it just does not reflect them back."
echo
echo "Then:"
echo "  - set a SPENDING LIMIT on the key in the Anthropic console (console.anthropic.com)"
echo "  - check the daily cap in lambda/config.mjs is the number you want"
echo "  - kill switch:  aws lambda update-function-configuration --function-name $FN \\"
echo "                    --environment 'Variables={SELF_FUNCTION=$FN,IP_SALT=<salt>,DISABLED=1}'"
echo
echo "CORS is an allowlist in lambda/config.mjs, not a wildcard. If the page is"
echo "served from an origin that is not on it, the browser will refuse the reply"
echo "and the console will say so plainly."
