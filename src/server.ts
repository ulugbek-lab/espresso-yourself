import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import app from "./app";
import { productsData } from "./libs/data";
import ProductModel from "./schema/Product.model";

mongoose
  .connect(process.env.MONGO_URL as string, {})
  .then(async () => {
    console.log("MongoDb connection succeed ");

    for (const product of productsData) {
      await ProductModel.findOneAndUpdate(
        {
          productName: product.productName,
          productSize: product.productSize,
          productVolume: product.productVolume,
        },
        //find the product and update it with productsData
        product,
        {
          //Update if exists, otherwise create it
          upsert: true, // upsert = update + insert
          new: true, // return updated document
        },
      );
    }

    console.log("Products seeded successfully!");

    const PORT = process.env.PORT ?? 3055;

    app.listen(PORT, function () {
      console.info(`The server is running successfully on port ${PORT}`);
      console.info(`Admin project on http://localhost:${PORT}/admin \n`);
    });
  })
  .catch((err) => console.log("ERROR on connection MongoDB", err));
