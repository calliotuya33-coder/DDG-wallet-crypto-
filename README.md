# DDG-wallet-crypto-

## Deploy on Render

1. Create a new `Static Site` service on Render.
2. Connect the repository and set the build command to:
   - `npm install && npm run build`
3. Set the publish directory to:
   - `dist`
4. Add the required environment variable:
   - `VITE_ALCHEMY_RPC_URL`
5. Deploy.

This repo also includes `render.yaml` for Render service configuration.

## Deploy on Vercel

1. Create a new project on Vercel and connect the repository.
2. Set the framework preset to `Other` or `Vite`.
3. Set the build command to:
   - `npm install && npm run build`
4. Set the output directory to:
   - `dist`
5. Add the required environment variable:
   - `VITE_ALCHEMY_RPC_URL`
6. Deploy.

This repo includes `vercel.json` for Vercel deployment configuration.
