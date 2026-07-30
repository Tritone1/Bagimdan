# Bağımdan Mobile

Expo SDK 54 mobile client for the Bağımdan product-listing marketplace. It shares the existing
Express API and PostgreSQL database with `frontend-nextjs`.

## Run on an Android emulator

1. Start PostgreSQL and the backend on port 5000.
2. Run `npm install` in this directory.
3. Run `npm run android`.

The Android emulator uses `http://10.0.2.2:5000` by default.

## Run on a physical phone

1. Copy `.env.example` to `.env.local`.
2. Find the computer's Wi-Fi IPv4 address with `ipconfig`.
3. Set `EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_IP:5000`.
4. Keep the phone and computer on the same Wi-Fi network.
5. Run `npm start` and scan the QR code with Expo Go.

Windows Firewall must allow Node.js and port 5000 on the private network.

## Production

Set `EXPO_PUBLIC_API_URL` to the deployed HTTPS backend before creating store builds. Never use
localhost or a private LAN address in a production build.

Run `npm run typecheck` before building.
