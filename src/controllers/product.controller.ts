import { Request, Response } from "express";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import ProductService from "../models/Product.service";
import { AdminRequest, ExtendedRequest } from "../libs/types/member";
import { ProductInput, ProductInquiry } from "../libs/types/product";
import { ProductCollection } from "../libs/enums/product.enums";
import { uploader } from "../libs/utils/uploadToCloudinary";

const productService = new ProductService();

const productController: T = {};
// SPA

productController.getProducts = async (req: Request, res: Response) => {
  try {
    console.log("getProducts");
    const { page, limit, order, productCollection, search } = req.query;
    const inquiry: ProductInquiry = {
      order: String(order),
      page: Number(page),
      limit: Number(limit),
    };
    if (productCollection)
      inquiry.productCollection = productCollection as ProductCollection;
    if (search) inquiry.search = String(search);

    const result = await productService.getProducts(inquiry);

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("ERROR, getProducts:", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

productController.getProduct = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("getProduct");
    const { id } = req.params;

    const memberId = req.member?._id ?? null;
    const result = await productService.getProduct(memberId, id);
    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("ERROR, getProduct", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

//BSSR
//getAllProducts----
productController.getAllProducts = async (req: AdminRequest, res: Response) => {
  try {
    console.log("getAllProducts");
    const search = String(req.query.search || "");
    const data = await productService.getAllProducts(search);
    res.render("products", { products: data, search });
  } catch (err) {
    console.log("ERROR, getAllProducts:", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

//createNewProducts----
productController.createNewProduct = async (
  req: AdminRequest,
  res: Response,
) => {
  try {
    console.log("createNewProducts");
    console.log(req.body);

    if (!req.files?.length)
      throw new Errors(HttpCode.INTERNAL_SERVER_ERROR, Message.CREATE_FAILED);

    // req.files contains the images uploaded by Multer
    const files = req.files as Express.Multer.File[];

    // Upload all images to Cloudinary
    const uploadedImages = await Promise.all(
      files.map((file) => uploader(file, "espresso-yourself/products")),
    );
    // Get Cloudinary URLs
    const imageUrls = uploadedImages.map((image: any) => image.secure_url);
    const data: ProductInput = req.body;

    // Save Cloudinary URLs instead of local file paths
    data.productImages = imageUrls;

    await productService.createNewProduct(data);

    res.send(
      `<script> alert("Successfully created"); window.location.replace('/admin/product/all')</script>`,
    );
  } catch (err) {
    console.log("ERROR, createNewProducts:", err);
    const message =
      err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
    res.send(
      `<script> alert("${message}"); window.location.replace('/admin/product/all')</script>`,
    );
  }
};

//updateChosenProduct
productController.updateChosenProduct = async (req: Request, res: Response) => {
  try {
    console.log("updateChosenProduct");

    const id = req.params.id;

    // Remove this frontend-only property before updating MongoDB.
    const { fromEditForm, ...input } = req.body;

    const result = await productService.updateChosenProduct(id, input);

    // Full edit form submission
    if (fromEditForm === "true") {
      return res.redirect("/admin/product/all");
    }

    // Axios status update
    return res.status(HttpCode.OK).json({
      data: result,
    });
  } catch (err) {
    console.log("ERROR, updateChosenProduct:", err);

    if (err instanceof Errors) {
      return res.status(err.code).json(err);
    }

    return res.status(Errors.standard.code).json(Errors.standard);
  }
};
productController.getEditProduct = async (req: Request, res: Response) => {
  try {
    const product = await productService.getProductById(req.params.id as any);
    res.render("edit-product", {
      product,
    });
  } catch (err) {
    console.log("ERROR, getEditProduct:", err);
    res.redirect("/admin/product/all");
  }
};

export default productController;
