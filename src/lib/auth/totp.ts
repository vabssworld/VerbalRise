import crypto from "node:crypto";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";
import { decryptSecret, encryptSecret, sha256Hex } from "@/lib/security/crypto";

export async function generateOwnerTotpEnrollment(email: string): Promise<{
  base32Secret: string;
  encryptedSecret: string;
  otpauthUri: string;
  qrDataUrl: string;
  recoveryCodes: string[];
  recoveryCodeHashes: string[];
}> {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: "VerbalRise Admin",
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });

  const otpauthUri = totp.toString();
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
    width: 240,
    margin: 2,
  });

  const recoveryCodes = Array.from({ length: 8 }, () =>
    `${crypto.randomBytes(2).toString("hex")}-${crypto.randomBytes(2).toString("hex")}`.toUpperCase()
  );
  const recoveryCodeHashes = recoveryCodes.map((code) => sha256Hex(code));

  return {
    base32Secret: secret.base32,
    encryptedSecret: encryptSecret(secret.base32),
    otpauthUri,
    qrDataUrl,
    recoveryCodes,
    recoveryCodeHashes,
  };
}

export function verifyTotpCode(encryptedSecret: string, code: string): boolean {
  const normalized = code.trim().replace(/\s+/g, "");
  if (!/^\d{6}$/.test(normalized)) {
    return false;
  }

  const base32 = decryptSecret(encryptedSecret);
  const totp = new OTPAuth.TOTP({
    issuer: "VerbalRise Admin",
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(base32),
  });

  const delta = totp.validate({ token: normalized, window: 1 });
  return delta !== null;
}
