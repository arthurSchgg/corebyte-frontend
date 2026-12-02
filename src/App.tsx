import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Loading } from "./components/State";
import { ProtectedRoute } from "./components/ProtectedRoute";
const Home = lazy(() => import("./pages/Home"));
const Catalog = lazy(() => import("./pages/Catalog"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Orders = lazy(() => import("./pages/Orders"));
const Profile = lazy(() => import("./pages/Profile"));
const Admin = lazy(() => import("./pages/Admin"));
const NotFound = lazy(() => import("./pages/NotFound"));
export default function App() {
  return <BrowserRouter><Suspense fallback={<div className="container page-content"><Loading label="Opening Corebyte..." /></div>}>
    <Routes><Route element={<Layout />}>
      <Route index element={<Home />} />
      <Route path="products" element={<Catalog />} /><Route path="products/:id" element={<ProductDetails />} />
      <Route path="login" element={<Login />} /><Route path="register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route path="cart" element={<Cart />} /><Route path="checkout" element={<Checkout />} />
        <Route path="orders" element={<Orders />} /><Route path="profile" element={<Profile />} />
      </Route>
      <Route element={<ProtectedRoute admin />}><Route path="admin" element={<Admin />} /></Route>
      <Route path="*" element={<NotFound />} />
    </Route></Routes>
  </Suspense></BrowserRouter>;
}
