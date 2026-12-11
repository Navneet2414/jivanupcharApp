# Jivan Upchar Mobile

## Connect the app to the backend

The app reads `EXPO_PUBLIC_API_URL` when it starts. Set it in
`healthboostermobile/.env.local` to the backend URL reachable from the device:

```text
EXPO_PUBLIC_API_URL=http://<computer-LAN-IP>:4000/api/v1
```

This workspace is configured to use `192.168.1.39`, the backend computer's
currently active Wi-Fi address. If that address changes, update `.env.local`.
For Expo Go on a phone, use the computer's LAN IP (not `localhost`) and keep
the phone and computer on the same network. Start the backend on port `4000`,
then restart Expo so it reloads the environment value. `localhost` is suitable
only when the app and backend run on the same machine or the emulator's
networking is configured for it.

Uploaded doctor photos and prescriptions use ImageKit when configured; otherwise
the backend stores them under `/uploads` and serves them from the same API host.
