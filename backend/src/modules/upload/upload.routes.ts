import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Request, Response, NextFunction, Router } from "express";
import multer from "multer";
import { requireAuth } from "../auth/auth.session";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB sesuai tapak-rules.md
const ALLOWED_MIME_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/svg+xml",
]);
const ALLOWED_FOLDERS = new Set(["properties", "branding", "ads"]);

// Vercel menggunakan read-only filesystem di luar /tmp
export const UPLOADS_ROOT = process.env.VERCEL
  ? path.join("/tmp", "tapak-uploads")
  : path.resolve(process.cwd(), "uploads");

function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case "image/webp":
      return ".webp";
    case "image/png":
      return ".png";
    case "image/svg+xml":
      return ".svg";
    default:
      return ".jpg";
  }
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const rawFolder = typeof req.body?.folder === "string" ? req.body.folder : "properties";
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "properties";
    const targetDir = path.join(UPLOADS_ROOT, folder);
    fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename: (_req, file, cb) => {
    const ext = getExtensionFromMime(file.mimetype);
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
    cb(null, `${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        Object.assign(
          new Error("Format gambar tidak didukung. Gunakan WebP, JPG, PNG, atau SVG."),
          { status: 400 }
        )
      );
      return;
    }
    cb(null, true);
  },
});

function handleSingleUpload(req: Request, res: Response, next: NextFunction) {
  upload.single("file")(req, res, (err: any) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
          success: false,
          error: "Ukuran gambar melebihi batas maksimum 5MB.",
        });
        return;
      }
      next(err);
      return;
    }

    if (!req.file) {
      res.status(400).json({ success: false, error: "File gambar wajib disertakan." });
      return;
    }

    const rawFolder = typeof req.body?.folder === "string" ? req.body.folder : "properties";
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "properties";
    const url = `/uploads/${folder}/${req.file.filename}`;

    res.status(201).json({
      success: true,
      data: {
        url,
        size: req.file.size,
        mimetype: req.file.mimetype,
      },
    });
  });
}

const router = Router();
router.post("/", requireAuth, handleSingleUpload);

export default router;
