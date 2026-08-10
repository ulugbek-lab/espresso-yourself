//express
import cors from "cors";
import express from "express";
import path from "path";
import router from "./router";
import routerAdmin from "./router-admin";
import cookieParser from "cookie-parser";
// Morgan formats
import morgan from "morgan";
import { MORGAN_FORMAT } from "./libs/config";
//Sessions
import session from "express-session";
import ConnectMongoDB from "connect-mongodb-session";
import { T } from "./libs/types/common";

//TCP 2.
const MongoDBStore = ConnectMongoDB(session);
const store = new MongoDBStore({
  uri: String(process.env.MONGO_URL),
  collection: "sessions",
});

/** 1-Entrance  */
const app = express();
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(".uploads"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(
  cors({
    credentials: true,
    origin: "http://localhost:3066",
  }),
);
app.use(cookieParser());
app.use(morgan(MORGAN_FORMAT));

/** 2- Sessions */

app.use(
  session({
    secret: String(process.env.SESSION_SECRET),
    cookie: {
      maxAge: 1000 * 3600 * 76, // 10 hours
    },
    store: store,
    resave: true,
    saveUninitialized: true,
  }),
);
app.use(function (req, res, next) {
  const sessionInstance = req.session as T;
  res.locals.member = sessionInstance.member;
  next();
});

/** 3- Views */
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

/** 4-Routers  */

app.use("/admin", routerAdmin); // SSR: EJS
app.use("/", router); //  SPA: REACT

export default app;
