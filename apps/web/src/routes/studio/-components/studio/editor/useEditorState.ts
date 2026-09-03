import {
	type CSSProperties,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import {
	type BackgroundShaderState,
	type BaseBackground,
	DEFAULT_BASE_BACKGROUND,
	DEFAULT_SHADER_STATE,
} from "./features/shaders";
import { parseStored, serialize } from "./storage";
import type {
	AspectRatioType,
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "./templates-engine";
import {
	migrateLayoutConfig,
	migrateProductBadges,
	TEMPLATE_REGISTRY,
} from "./templates-engine";

const INITIAL_PRODUCTS: ProductItemData[] = [
	{
		id: "p1",
		headline: "WHAT HAPPENED TO GOD",
		description: '"Mazisme" Beanie',
		image:
			"https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=400&q=80",
	},
	{
		id: "p2",
		headline: "NIKE",
		description: "Air Max 95 OG - Black/Neon",
		image:
			"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80",
	},
	{
		id: "p3",
		headline: "UNDERCOVER",
		description: "Life Crisis Teddy Plush",
		image:
			"https://images.unsplash.com/photo-1559563458-527698bf5295?w=400&q=80",
	},
];

const INITIAL_LAYOUT_CONFIG: TemplateElementLayout = migrateLayoutConfig({
	slots: {
		title: "header",
		logo: "footer",
		product_info: "product_card",
		clipart_badge: "product_card",
		cta: "product_card",
	},
	clipartBadge: "none",
	customTitleText: "Headline",
	customBrandText: "COMPLEX",
	ctaText: "Shop Now",
	brandMarkMode: "text",
	cardPreset: "full_image",
	contentScale: 1,
});

const STORAGE_KEY_PRODUCTS = "product_show_studio_products";
const STORAGE_KEY_LAYOUT = "product_show_studio_layout";
const STORAGE_KEY_BG_SHADER = "product_show_studio_bg_shader";

type EditorSnap = {
	products: ProductItemData[];
	layoutConfig: TemplateElementLayout;
	backgroundStyle: CSSProperties;
	baseBackground: BaseBackground;
	backgroundShader: BackgroundShaderState;
	activeTemplateId: string;
};

function cloneSnap(snap: EditorSnap): EditorSnap {
	return {
		products: structuredClone(snap.products),
		layoutConfig: structuredClone(snap.layoutConfig),
		backgroundStyle: { ...snap.backgroundStyle },
		baseBackground: structuredClone(snap.baseBackground),
		backgroundShader: structuredClone(snap.backgroundShader),
		activeTemplateId: snap.activeTemplateId,
	};
}

export function useEditorState({
	applyDuration,
}: {
	applyDuration: (next: number) => void;
}) {
	const [activeTemplateId, setActiveTemplateId] = useState("shuffle-one");
	const [products, setProducts] = useState<ProductItemData[]>(INITIAL_PRODUCTS);
	const [layoutConfig, setLayoutConfig] = useState<TemplateElementLayout>(
		INITIAL_LAYOUT_CONFIG,
	);
	const [backgroundStyle, setBackgroundStyle] = useState<CSSProperties>({
		background: "#000000",
	});
	const [baseBackground, setBaseBackground] = useState<BaseBackground>(
		DEFAULT_BASE_BACKGROUND,
	);
	const [backgroundShader, setBackgroundShader] =
		useState<BackgroundShaderState>(DEFAULT_SHADER_STATE);
	const [highlightedCopyId, setHighlightedCopyId] = useState<CopyItemId | null>(
		null,
	);
	const [aspectRatio, setAspectRatio] = useState<AspectRatioType>("9:16");
	const [canUndo, setCanUndo] = useState(false);
	const [canRedo, setCanRedo] = useState(false);

	// Hydrate persisted state after mount — SSR-safe (avoids server/client hydration mismatch
	// from reading localStorage in the useState initializer).
	useEffect(() => {
		const layoutResult = parseStored<TemplateElementLayout>(
			localStorage.getItem(STORAGE_KEY_LAYOUT),
		);
		if (layoutResult.data)
			setLayoutConfig(migrateLayoutConfig(layoutResult.data));
		else if (layoutResult.error)
			console.warn("Gagal membaca layout:", layoutResult.error);

		const productsResult = parseStored<ProductItemData[]>(
			localStorage.getItem(STORAGE_KEY_PRODUCTS),
		);
		if (productsResult.data) {
			setProducts(
				migrateProductBadges(
					productsResult.data,
					layoutResult.data?.clipartBadge,
				),
			);
		} else if (productsResult.error) {
			console.warn("Gagal membaca produk:", productsResult.error);
		}

		const shaderResult = parseStored<BackgroundShaderState>(
			localStorage.getItem(STORAGE_KEY_BG_SHADER),
		);
		if (shaderResult.data) setBackgroundShader(shaderResult.data);
		else if (shaderResult.error)
			console.warn("Gagal membaca shader:", shaderResult.error);
	}, []);

	const snapRef = useRef<EditorSnap>({
		products,
		layoutConfig,
		backgroundStyle,
		baseBackground,
		backgroundShader,
		activeTemplateId,
	});
	useEffect(() => {
		snapRef.current = {
			products,
			layoutConfig,
			backgroundStyle,
			baseBackground,
			backgroundShader,
			activeTemplateId,
		};
	}, [
		products,
		layoutConfig,
		backgroundStyle,
		baseBackground,
		backgroundShader,
		activeTemplateId,
	]);
	const pastRef = useRef<EditorSnap[]>([]);
	const futureRef = useRef<EditorSnap[]>([]);
	const applyingHistoryRef = useRef(false);

	const syncHistoryButtons = () => {
		setCanUndo(pastRef.current.length > 0);
		setCanRedo(futureRef.current.length > 0);
	};

	const commitHistory = () => {
		if (applyingHistoryRef.current) return;
		pastRef.current = [
			...pastRef.current.slice(-49),
			cloneSnap(snapRef.current),
		];
		futureRef.current = [];
		syncHistoryButtons();
	};

	const applySnap = (snap: EditorSnap) => {
		applyingHistoryRef.current = true;
		setProducts(snap.products);
		setLayoutConfig(snap.layoutConfig);
		setBackgroundStyle(snap.backgroundStyle);
		setBaseBackground(snap.baseBackground);
		setBackgroundShader(snap.backgroundShader);
		setActiveTemplateId(snap.activeTemplateId);
		queueMicrotask(() => {
			applyingHistoryRef.current = false;
		});
	};

	const undo = () => {
		const past = pastRef.current;
		if (past.length === 0) return;
		const prev = past[past.length - 1];
		pastRef.current = past.slice(0, -1);
		futureRef.current = [cloneSnap(snapRef.current), ...futureRef.current];
		applySnap(prev);
		syncHistoryButtons();
	};

	const redo = () => {
		const future = futureRef.current;
		if (future.length === 0) return;
		const next = future[0];
		futureRef.current = future.slice(1);
		pastRef.current = [...pastRef.current, cloneSnap(snapRef.current)];
		applySnap(next);
		syncHistoryButtons();
	};

	// Auto-sync products to LocalStorage
	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_KEY_PRODUCTS, serialize(products));
		} catch (e) {
			console.warn("Gagal menyimpan produk ke LocalStorage", e);
		}
	}, [products]);

	// Auto-sync layout & logo to LocalStorage
	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_KEY_LAYOUT, serialize(layoutConfig));
		} catch (e) {
			console.warn("Gagal menyimpan layout config ke LocalStorage", e);
		}
	}, [layoutConfig]);

	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_KEY_BG_SHADER, serialize(backgroundShader));
		} catch (e) {
			console.warn("Gagal menyimpan shader ke LocalStorage", e);
		}
	}, [backgroundShader]);

	const handleUpdateProduct = (id: string, patch: Partial<ProductItemData>) => {
		commitHistory();
		setProducts((prev) =>
			prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
		);
	};

	const handleAddProduct = () => {
		const newId = `p${Date.now()}`;
		const newItem: ProductItemData = {
			id: newId,
			headline: "NEW PRODUCT",
			description: "Product Description",
			image: undefined,
		};
		commitHistory();
		setProducts((prev) => [...prev, newItem]);
	};

	const handleDeleteProduct = (id: string) => {
		if (products.length <= 1) return;
		commitHistory();
		setProducts((prev) => prev.filter((p) => p.id !== id));
	};

	const handleReorderProducts = (newProducts: ProductItemData[]) => {
		commitHistory();
		setProducts(newProducts);
	};

	const handleResetProducts = () => {
		commitHistory();
		setProducts(
			migrateProductBadges(
				structuredClone(INITIAL_PRODUCTS),
				layoutConfig.clipartBadge,
			),
		);
	};

	const handleUpdateLayout = (patch: Partial<TemplateElementLayout>) => {
		commitHistory();
		setLayoutConfig((prev) => ({ ...prev, ...patch }));
	};

	const handleBackgroundChange = (style: CSSProperties) => {
		commitHistory();
		setBackgroundStyle(style);
	};

	// No commitHistory here: base background always changes together with
	// backgroundStyle (same interaction), whose handler already snapshots.
	const handleBaseBackgroundChange = (b: BaseBackground) => {
		setBaseBackground(b);
	};

	const handleBackgroundShaderChange = (s: BackgroundShaderState) => {
		commitHistory();
		setBackgroundShader(s);
	};

	const handleAspectRatioChange = (next: AspectRatioType) => {
		if (next === aspectRatio) return;
		setAspectRatio(next);
	};

	const handleSelectTemplate = (templateId: string) => {
		if (templateId === activeTemplateId) return;
		commitHistory();
		setActiveTemplateId(templateId);
		applyDuration(TEMPLATE_REGISTRY[templateId]?.durationSec ?? 6);
	};

	const handleReplaceProducts = (next: ProductItemData[]) => {
		setProducts(next);
	};

	const handleHighlightCopy = useCallback((id: CopyItemId | null) => {
		setHighlightedCopyId(id);
	}, []);

	return {
		activeTemplateId,
		products,
		layoutConfig,
		backgroundStyle,
		baseBackground,
		backgroundShader,
		highlightedCopyId,
		aspectRatio,
		canUndo,
		canRedo,

		undo,
		redo,
		commitHistory,

		handleUpdateProduct,
		handleAddProduct,
		handleDeleteProduct,
		handleReorderProducts,
		handleResetProducts,
		handleUpdateLayout,
		handleBackgroundChange,
		handleBaseBackgroundChange,
		handleBackgroundShaderChange,
		handleAspectRatioChange,
		handleSelectTemplate,
		handleReplaceProducts,
		handleHighlightCopy,
	};
}
