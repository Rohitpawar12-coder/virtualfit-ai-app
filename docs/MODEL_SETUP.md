# Model setup
1. Create a Hugging Face account and a Read token.
2. Set `HF_TOKEN` on the server and redeploy.
3. `/health` should show `"configured": true` (the token itself is not checked).

Paid alternative: leave `HF_TOKEN` unset and set `FASHN_API_KEY`.
