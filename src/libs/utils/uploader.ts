import multer from "multer";
import path from "path";
import { v4 } from "uuid";

/** MULTER IMAGE UPLOADER  */
function getTargetImageStorage(address: any) {
  return multer.diskStorage({
    destination: function (req, title, cb) {
      cb(null, `./uploads/${address}`);
    },
    filename: function (req, file, cb) {
      const extention = path.parse(file.originalname).ext;
      const random_name = v4() + extention;
      cb(null, random_name);
    },
  });
}

const makeUploader = (address: string) => {
  const storage = getTargetImageStorage(address);
  return multer({ storage: storage });
};

export default makeUploader;

