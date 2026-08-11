import cloudinary from "./cloudinary";
import { Readable } from "stream";

export const uploader = async (file: Express.Multer.File, folder: string) => {
  return new Promise((resolve, reject) => {
    if (file.path) {
      cloudinary.uploader.upload(
        file.path,
        {
          folder,
          resource_type: "image",
        },
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        },
      );
    } else if (file.buffer) {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
        },
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        },
      );

      const bufferStream = Readable.from(file.buffer);

      bufferStream.pipe(uploadStream);
    } else {
      reject(new Error("No file data found"));
    }
  });
};
