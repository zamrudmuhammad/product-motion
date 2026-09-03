import {
	type CSSProperties,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import type { StudioTabId } from "./common/StudioSidebar";
import {
	type BackgroundShaderState,
	type BaseBackground,
	DEFAULT_BASE_BACKGROUND,
	DEFAULT_SHADER_STATE,
} from "./editor/features/shaders";
import {
	migrateLayoutConfig,
	migrateProductBadges,
} from "./editor/templates-engine/layout-items";
import { TEMPLATE_REGISTRY } from "./editor/templates-engine/registry";
import type {
	AspectRatioType,
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "./editor/templates-engine/types";
import { clampDurationSec, type PreviewFps } from "./editor/timeline-constants";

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
const STORAGE_KEY_PREVIEW_FPS = "product_show_studio_preview_fps";
const STORAGE_KEY_BG_SHADER = "product_show_studio_bg_shader";

const STORAGE_VERSION = 1;

type Stored<T> = { version: number; data: T };

type EditorSnap = {
	products: ProductItemData[];
	layoutConfig: TemplateElementLayout;
	backgroundStyle: CSSProperties;
	baseBackground: BaseBackground;
	backgroundShader: BackgroundShaderState;
	activeTemplateId: string;
};

function serialize<T>(data: T): string {
	return JSON.stringify({ version: STORAGE_VERSION, data });
}

function parseStored<T>(raw: string | null): { data?: T; error?: string } {
	if (!raw) return {};
	try {
		const parsed = JSON.parse(raw) as Stored<T>;
		if (parsed.version !== STORAGE_VERSION) {
			return { error: `Storage version mismatch: ${parsed.version}` };
		}
		return { data: parsed.data };
	} catch {
		return { error: "Corrupt storage" };
	}
}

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

function readPreviewFps(): PreviewFps {
	if (typeof window === "undefined") return 60;
	const { data, error } = parseStored<number>(
		localStorage.getItem(STORAGE_KEY_PREVIEW_FPS),
	);
	if (error) {
		console.warn("Gagal membaca preview FPS:", error);
		return 60;
	}
	return data === 30 ? 30 : 60;
}

export function useStudioState() {
	const [activeTab, setActiveTab] = useState<StudioTabId>("editor");
	const [displayTab, setDisplayTab] = useState<StudioTabId>("editor");
	const [fadeState, setFadeState] = useState<"in" | "out">("in");

	const [activeTemplateId, setActiveTemplateId] = useState("shuffle-one");
	const [products, setProducts] = useState<ProductItemData[]>(INITIAL_PRODUCTS);
	const [layoutConfig, setLayoutConfig] = useState<TemplateElementLayout>(
		INITIAL_LAYOUT_CONFIG,
	);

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
	const [currentTimeSec, setCurrentTimeSec] = useState(0);
	const [isPlaying, setIsPlaying] = useState(false);
	const [previewFps, setPreviewFps] = useState<PreviewFps>(readPreviewFps);
	const [durationSec, setDurationSec] = useState(
		() => TEMPLATE_REGISTRY["shuffle-one"]?.durationSec ?? 6,
	);
	const [aspectRatio, setAspectRatio] = useState<AspectRatioType>("9:16");
	const [canUndo, setCanUndo] = useState(false);
	const [canRedo, setCanRedo] = useState(false);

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
			localStorage.setItem(STORAGE_KEY_PREVIEW_FPS, serialize(previewFps));
		} catch (e) {
			console.warn("Gagal menyimpan preview FPS ke LocalStorage", e);
		}
	}, [previewFps]);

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

	const applyDuration = (next: number) => {
		const duration = clampDurationSec(next);
		setDurationSec(duration);
		setCurrentTimeSec((prev) => (prev >= duration ? 0 : prev));
	};

	const handleSelectTemplate = (templateId: string) => {
		if (templateId === activeTemplateId) return;
		commitHistory();
		setActiveTemplateId(templateId);
		applyDuration(TEMPLATE_REGISTRY[templateId]?.durationSec ?? 6);
	};

	const handleTogglePlay = () => {
		setIsPlaying((playing) => !playing);
	};

	const handleSeek = (time: number) => {
		setCurrentTimeSec(time);
	};

	const handlePreviewFpsChange = (fps: PreviewFps) => {
		setPreviewFps(fps);
	};

	const handleDurationChange = (next: number) => {
		applyDuration(next);
	};

	const handleReplaceProducts = (next: ProductItemData[]) => {
		setProducts(next);
	};

	const handleHighlightCopy = useCallback((id: CopyItemId | null) => {
		setHighlightedCopyId(id);
	}, []);

	const handleSelectTab = (newTab: StudioTabId) => {
		if (newTab === activeTab) return;
		setFadeState("out");
		setActiveTab(newTab);
		setTimeout(() => {
			setDisplayTab(newTab);
			setFadeState("in");
		}, 150);
	};

	const undoRef = useRef(undo);
	const redoRef = useRef(redo);
	const displayTabRef = useRef(displayTab);
	// biome-ignore lint/correctness/useExhaustiveDependencies: undo/redo only use refs and stable setters, so displayTab is the only state that needs to be mirrored.
	useEffect(() => {
		undoRef.current = undo;
		redoRef.current = redo;
		displayTabRef.current = displayTab;
	}, [displayTab]);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement | null;
			const typing =
				target &&
				(target.tagName === "INPUT" ||
					target.tagName === "TEXTAREA" ||
					target.tagName === "SELECT" ||
					target.isContentEditable ||
					Boolean(
						target.closest('input, textarea, select, [contenteditable="true"]'),
					));
			if (typing) return;
			if (
				(event.key === " " || event.code === "Space") &&
				!event.metaKey &&
				!event.ctrlKey &&
				!event.altKey
			) {
				if (event.repeat || displayTabRef.current !== "editor") return;
				event.preventDefault();
				event.stopPropagation();
				for (const el of document.querySelectorAll(
					'[data-slot="dropdown-menu-trigger"][data-state="open"]',
				) as NodeListOf<HTMLElement>) {
					el.click();
				}
				setIsPlaying((playing) => !playing);
				return;
			}
			if (!(event.metaKey || event.ctrlKey)) return;
			if (event.key === "z" && !event.shiftKey) {
				event.preventDefault();
				undoRef.current();
				return;
			}
			if ((event.key === "z" && event.shiftKey) || event.key === "y") {
				event.preventDefault();
				redoRef.current();
			}
		};
		window.addEventListener("keydown", onKey, true);
		return () => window.removeEventListener("keydown", onKey, true);
	}, []);

	// Timeline Playback Loop
	useEffect(() => {
		if (!isPlaying) return;

		const frameDur = 1 / previewFps;
		let rafId = 0;
		let lastMs = performance.now();
		let carrySec = 0;

		const tick = (nowMs: number) => {
			const elapsed = Math.min(0.1, (nowMs - lastMs) / 1000);
			lastMs = nowMs;
			carrySec += elapsed;

			if (carrySec >= frameDur) {
				const steps = Math.floor(carrySec / frameDur);
				carrySec -= steps * frameDur;
				const delta = steps * frameDur;
				setCurrentTimeSec((prev) => {
					const next = prev + delta;
					return next >= durationSec ? next % durationSec : next;
				});
			}

			rafId = requestAnimationFrame(tick);
		};

		rafId = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(rafId);
	}, [isPlaying, durationSec, previewFps]);

	return {
		activeTab,
		displayTab,
		fadeState,
		handleSelectTab,

		activeTemplateId,
		products,
		layoutConfig,
		backgroundStyle,
		baseBackground,
		backgroundShader,
		highlightedCopyId,
		currentTimeSec,
		isPlaying,
		previewFps,
		durationSec,
		aspectRatio,
		canUndo,
		canRedo,

		undo,
		redo,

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

		handleTogglePlay,
		handleSeek,
		handlePreviewFpsChange,
		handleDurationChange,
		handleReplaceProducts,
		handleHighlightCopy,

		commitHistory,
	};
}
