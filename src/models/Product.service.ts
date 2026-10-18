import { shapeIntoMongooseObjectId } from "../libs/config";
import { ProductStatus } from "../libs/enums/product.enums";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import {
  Product,
  ProductInput,
  ProductInquiry,
  ProductUpdateInput,
} from "../libs/types/product";
import redis from "../libs/utils/redis.cache";
import ProductModel from "../schema/Product.model";
import { ObjectId } from "mongoose";
import ViewService from "./View.service";
import { ViewInput } from "../libs/types/view";
import { ViewGroup } from "../libs/enums/view.enum";

class ProductService {
  private readonly productModel;
  public viewService;

  constructor() {
    this.productModel = ProductModel;
    this.viewService = new ViewService();
  }

  /**SPA */
  public async getProducts(inquiry: ProductInquiry): Promise<Product[]> {
    //Check cache first
    const cacheKey = `products:${JSON.stringify(inquiry)}`;
    const cachedProducts = await redis.get<Product[]>(cacheKey);
    if (cachedProducts) {
      console.log("🔥CACHE HIT");
      return cachedProducts;
    }
    console.log("❌CACHE MISS");

    //SORT COLLECTIOM
    const match: T = { productStatus: ProductStatus.PROCESS };
    if (inquiry.productCollection)
      match.productCollection = inquiry.productCollection;
    //SORT SEARCH
    if (inquiry.search) {
      match.productName = { $regex: new RegExp(inquiry.search, "i") }; //case-insensitive
    }
    //SORT ORDER
    const sort: T =
      inquiry.order === "productPrice"
        ? { [inquiry.order]: 1 } // we need key. so []is used, its actually {productPrice}
        : { [inquiry.order]: -1 };

    const result = await this.productModel.aggregate([
      //Pipeline needs for grouping and later adding lookup
      { $match: match },
      { $sort: sort },
      { $skip: (inquiry.page * 1 - 1) * inquiry.limit },
      { $limit: inquiry.limit * 1 },
    ]);
    // Save result in redis
    await redis.set(cacheKey, result, {
      ex: 60 * 5,
    });
    console.log("💾 PRODUCTS SAVED TO CACHE");

    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
    return result;
  }

  public async getProduct(
    memberId: ObjectId | null,
    id: string | string[],
  ): Promise<Product> {
    const productId = shapeIntoMongooseObjectId(id);
    let result = await this.productModel
      .findOne({
        _id: productId,
        productStatus: ProductStatus.PROCESS,
      })
      .exec();

    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
    //TODO: If auth users => first => view log creation

    if (memberId) {
      // 1. check view log existance
      const input: ViewInput = {
        memberId: memberId,
        viewRefId: productId,
        viewGroup: ViewGroup.PRODUCT,
      };

      const existView = await this.viewService.checkViewExistance(input);

      // 2. insert view to db
      if (!existView) {
        console.log("PLANING TO INSERT NEW VIEW ");

        await this.viewService.insertMemberView(input);
      }
      // 3. increase counts
      const result = await this.productModel
        .findByIdAndUpdate(
          productId,
          { $inc: { productViews: +1 } },
          { new: true },
        )
        .exec();
    }
    return result;
  }

  //SSR
  //getAllProducts-----

  public async getAllProducts(search?: string): Promise<Product[]> {
    const match: T = {};
    if (search) {
      match.$or = [
        {
          productName: {
            $regex: new RegExp(search, "i"),
          },
        },
        {
          productCollection: {
            $regex: new RegExp(search, "i"),
          },
        },
      ];
    }
    const result = await this.productModel.find(match).exec();
    return result;
  }
  //createNewProducts-----

  public async createNewProduct(input: ProductInput): Promise<Product> {
    try {
      return await this.productModel.create(input);
    } catch (err) {
      console.error("ERROR, model: createNewProduct", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }
  //UpdateChosenProducts-----

  public async updateChosenProduct(
    id: string | string[],
    input: ProductUpdateInput,
  ): Promise<Product> {
    // string => objectId
    id = shapeIntoMongooseObjectId(id);

    const result = await this.productModel
      .findOneAndUpdate({ _id: id }, input, { new: true })
      .exec();
    if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

    return result;
  }
  
  public async getProductById(id: string): Promise<Product> {
    const productId = shapeIntoMongooseObjectId(id);

    const result = await this.productModel.findById(productId).exec();

    if (!result) {
      throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
    }

    return result;
  }
}

export default ProductService;
