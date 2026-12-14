import { resolve } from 'path'

/** Where uploaded images are stored on disk (mount a volume here in Docker). */
export function uploadDir() {
  return resolve(process.env.UPLOAD_DIR || './uploads')
}
