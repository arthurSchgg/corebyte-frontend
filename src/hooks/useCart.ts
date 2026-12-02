import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
const cartKey = ["cart"] as const;
export function useCart() {
  const { token } = useAuth();
  return useQuery({ queryKey: cartKey, queryFn: ({ signal }) => api.cart(signal), enabled: Boolean(token), staleTime: 15_000 });
}
export function useCartActions() {
  const client = useQueryClient();
  const sync = async () => {
    sessionStorage.removeItem("corebyte.checkout.requestId");
    await client.invalidateQueries({ queryKey: cartKey });
  };
  const add = useMutation({ mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) => api.addToCart(productId, quantity), onSuccess: sync });
  const update = useMutation({ mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) => api.updateCartItem(itemId, quantity), onSuccess: sync });
  const remove = useMutation({ mutationFn: api.removeCartItem, onSuccess: sync });
  return { add, update, remove };
}
