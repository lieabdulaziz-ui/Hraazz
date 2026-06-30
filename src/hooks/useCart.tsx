import * as React from "react";

export type Modifier = {
    id: string;
    name: string;
    price: number;
};

export type Product = {
    id: string;
    name: string;
    description?: string;
    basePrice: number;
    category: string;
    availableModifiers?: Modifier[];
};

export type CartItem = {
    lineId: string;
    productId: string;
    name: string;
    basePrice: number;
    selectedModifiers: Modifier[];
    quantity: number;
};

type CartState = {
    items: CartItem[];
};

type Action =
    | { type: "HYDRATE"; payload: CartState }
    | {
        type: "ADD";
        payload: {
            product: Product;
            modifiers?: Modifier[];
            quantity?: number;
        };
    }
    | { type: "REMOVE"; payload: { lineId: string } }
    | { type: "SET_QTY"; payload: { lineId: string; quantity: number } }
    | { type: "CLEAR" };

const STORAGE_KEY = "cafe.cart.v1";
const initial: CartState = { items: [] };

function lineKey(productId: string, mods: Modifier[]) {
    return (
        productId +
        "::" +
        mods
            .map((m) => m.id)
            .sort()
            .join(",")
    );
}

export function calcLineTotal(item: CartItem) {
    const modSum = item.selectedModifiers.reduce((s, m) => s + m.price, 0);
    return (item.basePrice + modSum) * item.quantity;
}

function reducer(state: CartState, action: Action): CartState {
    switch (action.type) {
        case "HYDRATE":
            return action.payload;
        case "ADD": {
            const mods = action.payload.modifiers ?? [];
            const qty = action.payload.quantity ?? 1;
            const key = lineKey(action.payload.product.id, mods);
            const existing = state.items.find(
                (i) => lineKey(i.productId, i.selectedModifiers) === key,
            );
            if (existing) {
                return {
                    items: state.items.map((i) =>
                        i === existing ? { ...i, quantity: i.quantity + qty } : i,
                    ),
                };
            }
            const p = action.payload.product;
            return {
                items: [
                    ...state.items,
                    {
                        lineId: key + "::" + Math.random().toString(36).slice(2, 8),
                        productId: p.id,
                        name: p.name,
                        basePrice: p.basePrice,
                        selectedModifiers: mods,
                        quantity: qty,
                    },
                ],
            };
        }
        case "REMOVE":
            return {
                items: state.items.filter((i) => i.lineId !== action.payload.lineId),
            };
        case "SET_QTY":
            return {
                items: state.items
                    .map((i) =>
                        i.lineId === action.payload.lineId
                            ? { ...i, quantity: Math.max(0, action.payload.quantity) }
                            : i,
                    )
                    .filter((i) => i.quantity > 0),
            };
        case "CLEAR":
            return { items: [] };
        default:
            return state;
    }
}

type CartContextValue = {
    items: CartItem[];
    hydrated: boolean;
    addItem: (product: Product, modifiers?: Modifier[], quantity?: number) => void;
    removeItem: (lineId: string) => void;
    setQuantity: (lineId: string, quantity: number) => void;
    clear: () => void;
    totalPrice: number;
    totalCount: number;
};

const CartContext = React.createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
    const [state, dispatch] = React.useReducer(reducer, initial);
    const [hydrated, setHydrated] = React.useState(false);

    // Rehydrate from localStorage
    React.useEffect(() => {
        try {
            if (typeof window === "undefined") return;
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as CartState;
                if (parsed && Array.isArray(parsed.items)) {
                    dispatch({ type: "HYDRATE", payload: parsed });
                }
            }
        } catch {
            /* ignore */
        } finally {
            setHydrated(true);
        }
    }, []);

    // Persist
    React.useEffect(() => {
        if (!hydrated) return;
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
            /* ignore */
        }
    }, [state, hydrated]);

    const totalPrice = React.useMemo(
        () => state.items.reduce((s, i) => s + calcLineTotal(i), 0),
        [state.items],
    );
    const totalCount = React.useMemo(
        () => state.items.reduce((s, i) => s + i.quantity, 0),
        [state.items],
    );

    const value: CartContextValue = {
        items: state.items,
        hydrated,
        addItem: (product, modifiers, quantity) =>
            dispatch({ type: "ADD", payload: { product, modifiers, quantity } }),
        removeItem: (lineId) => dispatch({ type: "REMOVE", payload: { lineId } }),
        setQuantity: (lineId, quantity) =>
            dispatch({ type: "SET_QTY", payload: { lineId, quantity } }),
        clear: () => dispatch({ type: "CLEAR" }),
        totalPrice,
        totalCount,
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
    const ctx = React.useContext(CartContext);
    if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
    return ctx;
}
