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
	applyTemplateDefaultSlots,
	DEFAULT_BRAND_LOGO_SRC,
	DEFAULT_CURRENCY,
	markCustomNodesUnplaced,
	migrateLayoutConfig,
	migrateProductBadges,
	SAMPLE_PRODUCTS,
	TEMPLATE_REGISTRY,
} from "./templates-engine";

// AGENT NOTE: `customTitleText` is project-global user content. Template-only
// placeholders (notably Promo Marquee's `50%\nOFF`) must not be written here;
// legacy placeholder values are normalized during layout migration.

const INITIAL_PRODUCTS: ProductItemData[] = SAMPLE_PRODUCTS.slice(0, 6);

/**
 * The subset of `TemplateElementLayout` that's this template's own VISUAL
 * IDENTITY — both structure (`nodes`/`slots`/`layoutOrder`/`cardTopCount`,
 * "which zone each item sits in") and look (`copyStyles`/`cardPreset`/
 * `zoneSpacing`/`zoneScale`/`clipartBadge` — a badge's Position/Align, a
 * card's corner treatment, etc). This is what gets remembered PER TEMPLATE
 * — see `snapshotByTemplate` below and the root AGENTS.md gotcha.
 *
 * Deliberately EXCLUDES project-level content that should survive a
 * template switch instead of resetting: `customTitleText`/`customBrandText`/
 * `ctaText` (the user's own copy), `currency`, `productInfoHidden`,
 * `cardTransition` (explicitly a project-level default, not per-template —
 * see its doc comment on `TemplateElementLayout`), `brandLogoImage`/
 * `brandMarkMode`, and `cardRadius` (no template currently opinion-izes it).
 * Real user reports this fixes:
 * - Editing a badge's Position while on template B, then switching to
 *   template A or C (visited or not) showed B's Position/style bleeding
 *   through — because only structure was ever remembered per template;
 *   `copyStyles` etc lived directly on the single shared `layoutConfig`
 *   with no per-template memory at all.
 * - `brandMarkMode` used to be tracked HERE (per-template) instead of
 *   alongside `brandLogoImage`: switching to a template not yet customized
 *   this session fell back to that template's own `registry.ts` default —
 *   always `"text"` — silently flipping a user-uploaded logo back to the
 *   text badge even though `brandLogoImage` itself was untouched, reading
 *   as "the logo changed/disappeared" on template switch.
 */
type TemplateSnapshotLayout = Pick<
	TemplateElementLayout,
	| "nodes"
	| "slots"
	| "layoutOrder"
	| "cardTopCount"
	| "copyStyles"
	| "cardPreset"
	| "zoneSpacing"
	| "zoneScale"
	| "clipartBadge"
	| "cardRect"
	| "cardScale"
	| "cardHidden"
>;

type TemplateSnapshot = {
	/** Guards against restoring a snapshot produced by another template. */
	templateId: string;
	layout: TemplateSnapshotLayout;
};

function isTemplateSnapshotFor(
	templateId: string,
	value: unknown,
): value is TemplateSnapshot {
	if (!value || typeof value !== "object") return false;
	const candidate = value as Partial<TemplateSnapshot>;
	return (
		candidate.templateId === templateId &&
		Boolean(candidate.layout) &&
		typeof candidate.layout === "object"
	);
}

function extractTemplateSnapshot(
	layout: TemplateElementLayout,
	templateId: string,
): TemplateSnapshot {
	return {
		templateId,
		layout: {
			nodes: layout.nodes,
			slots: layout.slots,
			layoutOrder: layout.layoutOrder,
			cardTopCount: layout.cardTopCount,
			copyStyles: layout.copyStyles,
			cardPreset: layout.cardPreset,
			zoneSpacing: layout.zoneSpacing,
			zoneScale: layout.zoneScale,
			clipartBadge: layout.clipartBadge,
			// The Card Pack's own free position/size on the main canvas — part of
			// this template's structural identity now, same reasoning as `nodes`
			// (which already carries each free item's own `rect`).
			cardRect: layout.cardRect,
			cardScale: layout.cardScale,
			cardHidden: layout.cardHidden,
		},
	};
}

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
	brandLogoImage: DEFAULT_BRAND_LOGO_SRC,
	brandMarkMode: "logo",
	cardPreset: "full_gap",
	currency: DEFAULT_CURRENCY,
});

const STORAGE_KEY_PRODUCTS = "product_show_studio_products";
const STORAGE_KEY_LAYOUT = "product_show_studio_layout";
const STORAGE_KEY_BG_SHADER = "product_show_studio_bg_shader";
const STORAGE_KEY_BG_STYLE = "product_show_studio_bg_style";
const STORAGE_KEY_BASE_BG = "product_show_studio_base_bg";
const STORAGE_KEY_ACTIVE_TEMPLATE = "product_show_studio_active_template";
const STORAGE_KEY_SNAPSHOT_BY_TEMPLATE =
	"product_show_studio_snapshot_by_template";

type EditorSnap = {
	products: ProductItemData[];
	layoutConfig: TemplateElementLayout;
	backgroundStyle: CSSProperties;
	baseBackground: BaseBackground;
	backgroundShader: BackgroundShaderState;
	activeTemplateId: string;
	snapshotByTemplate: Record<string, TemplateSnapshot>;
};

function cloneSnap(snap: EditorSnap): EditorSnap {
	return {
		products: structuredClone(snap.products),
		layoutConfig: structuredClone(snap.layoutConfig),
		backgroundStyle: { ...snap.backgroundStyle },
		baseBackground: structuredClone(snap.baseBackground),
		backgroundShader: structuredClone(snap.backgroundShader),
		activeTemplateId: snap.activeTemplateId,
		snapshotByTemplate: structuredClone(snap.snapshotByTemplate),
	};
}

export function useEditorState({
	applyDuration,
}: {
	/** Template-driven duration change (must be a no-op once the user has
	 * explicitly picked a duration — see `usePlayback`'s `applyTemplateDuration`). */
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
	// Per-template placement + look memory — persisted to localStorage (see
	// the hydrate/auto-sync effects below) so a reload keeps every visited
	// template's own state instead of falling back to defaults. Only an
	// explicit reset action (Timeline reset menu) clears a template's
	// CURRENT `layoutConfig`; it never touches this map or localStorage
	// directly — the reset value simply becomes what gets snapshotted the
	// next time the user switches away from that template.
	// See TemplateSnapshot's doc comment and handleSelectTemplate.
	const [snapshotByTemplate, setSnapshotByTemplate] = useState<
		Record<string, TemplateSnapshot>
	>({});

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

		const bgStyleResult = parseStored<CSSProperties>(
			localStorage.getItem(STORAGE_KEY_BG_STYLE),
		);
		if (bgStyleResult.data) setBackgroundStyle(bgStyleResult.data);
		else if (bgStyleResult.error)
			console.warn("Gagal membaca background:", bgStyleResult.error);

		const baseBgResult = parseStored<BaseBackground>(
			localStorage.getItem(STORAGE_KEY_BASE_BG),
		);
		if (baseBgResult.data) setBaseBackground(baseBgResult.data);
		else if (baseBgResult.error)
			console.warn("Gagal membaca base background:", baseBgResult.error);

		const activeTemplateResult = parseStored<string>(
			localStorage.getItem(STORAGE_KEY_ACTIVE_TEMPLATE),
		);
		if (activeTemplateResult.data)
			setActiveTemplateId(activeTemplateResult.data);
		else if (activeTemplateResult.error)
			console.warn("Gagal membaca template aktif:", activeTemplateResult.error);

		const snapshotByTemplateResult = parseStored<
			Record<string, TemplateSnapshot>
		>(localStorage.getItem(STORAGE_KEY_SNAPSHOT_BY_TEMPLATE));
		if (snapshotByTemplateResult.data) {
			// Drop snapshots from the old shared-layout format (or entries saved
			// under the wrong template key) during hydration. Keeping them around
			// would make every later switch repeatedly reconsider unsafe state.
			const validSnapshots = Object.fromEntries(
				Object.entries(snapshotByTemplateResult.data).filter(
					([templateId, snapshot]) =>
						isTemplateSnapshotFor(templateId, snapshot),
				),
			) as Record<string, TemplateSnapshot>;
			setSnapshotByTemplate(validSnapshots);
		} else if (snapshotByTemplateResult.error)
			console.warn(
				"Gagal membaca memori per-template:",
				snapshotByTemplateResult.error,
			);
	}, []);

	const snapRef = useRef<EditorSnap>({
		products,
		layoutConfig,
		backgroundStyle,
		baseBackground,
		backgroundShader,
		activeTemplateId,
		snapshotByTemplate,
	});
	useEffect(() => {
		snapRef.current = {
			products,
			layoutConfig,
			backgroundStyle,
			baseBackground,
			backgroundShader,
			activeTemplateId,
			snapshotByTemplate,
		};
	}, [
		products,
		layoutConfig,
		backgroundStyle,
		baseBackground,
		backgroundShader,
		activeTemplateId,
		snapshotByTemplate,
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
		setSnapshotByTemplate(snap.snapshotByTemplate);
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

	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_KEY_BG_STYLE, serialize(backgroundStyle));
		} catch (e) {
			console.warn("Gagal menyimpan background ke LocalStorage", e);
		}
	}, [backgroundStyle]);

	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_KEY_BASE_BG, serialize(baseBackground));
		} catch (e) {
			console.warn("Gagal menyimpan base background ke LocalStorage", e);
		}
	}, [baseBackground]);

	useEffect(() => {
		try {
			localStorage.setItem(
				STORAGE_KEY_ACTIVE_TEMPLATE,
				serialize(activeTemplateId),
			);
		} catch (e) {
			console.warn("Gagal menyimpan template aktif ke LocalStorage", e);
		}
	}, [activeTemplateId]);

	useEffect(() => {
		try {
			localStorage.setItem(
				STORAGE_KEY_SNAPSHOT_BY_TEMPLATE,
				serialize(snapshotByTemplate),
			);
		} catch (e) {
			console.warn("Gagal menyimpan memori per-template ke LocalStorage", e);
		}
	}, [snapshotByTemplate]);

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

	/**
	 * Switching templates now has PER-TEMPLATE memory (placement AND look)
	 * instead of unconditionally resetting to hardcoded defaults, and instead
	 * of silently inheriting whatever the outgoing template's edits left on
	 * the shared `layoutConfig`:
	 *   1. Snapshot the OUTGOING template's current `TemplateSnapshot`
	 *      (zones/order/card-top-split AND copyStyles/cardPreset/zoneSpacing/
	 *      zoneScale/clipartBadge) into `snapshotByTemplate[activeTemplateId]`
	 *      — `brandMarkMode` is deliberately NOT in here, see
	 *      `TemplateSnapshot`'s doc comment.
	 *   2. Look up the INCOMING template's own remembered snapshot — if the
	 *      user visited it before this session, restore EXACTLY what they
	 *      left there (placement AND look).
	 *   3. Only if the incoming template has NEVER been visited this session,
	 *      fall back to ITS OWN `registry.ts` `defaultSlots` + `defaultLook`
	 *      — never `prev` (the outgoing template's current state) — so a
	 *      never-visited template always shows its own designed-for look,
	 *      not whatever the previous template happened to be styled as. And
	 *      since `defaultSlots` only covers built-in items, mark any custom
	 *      text/image node `unplaced` (see `markCustomNodesUnplaced`) rather
	 *      than let it keep whatever zone the outgoing template left it in —
	 *      user re-places it from the Layers panel's "Belum ditempatkan".
	 * Before this, every switch force-reset to `defaultSlots`, which fixed
	 * the very first "foreign zone" bug but introduced a NEW regression:
	 * switching A → B → A wiped out whatever the user had just arranged on
	 * A, since nothing remembered it. See the root AGENTS.md gotcha.
	 */
	const handleSelectTemplate = (templateId: string) => {
		if (templateId === activeTemplateId) return;
		commitHistory();

		const outgoingSnapshot = extractTemplateSnapshot(
			layoutConfig,
			activeTemplateId,
		);
		setSnapshotByTemplate((prev) => ({
			...prev,
			[activeTemplateId]: outgoingSnapshot,
		}));

		setActiveTemplateId(templateId);
		applyDuration(TEMPLATE_REGISTRY[templateId]?.durationSec ?? 6);

		const candidate = snapshotByTemplate[templateId];
		// Snapshots written before per-template ownership was tracked (or copied
		// under the wrong key by the old shared-layout flow) are unsafe to restore.
		// Ignore them once and let this template rebuild from its own defaults.
		const remembered = isTemplateSnapshotFor(templateId, candidate)
			? candidate
			: undefined;
		const meta = TEMPLATE_REGISTRY[templateId];
		setLayoutConfig((prev) => {
			if (remembered) return { ...prev, ...remembered.layout };
			// Clear every field that belongs to a template's visual identity before
			// applying the incoming template's manifest. This prevents omitted
			// optional defaults (for example cardTopCount/cardScale/cardHidden)
			// from inheriting the outgoing template's state through `{ ...prev }`.
			let next: TemplateElementLayout = {
				...prev,
				nodes: undefined,
				slots: undefined,
				layoutOrder: undefined,
				cardTopCount: undefined,
				copyStyles: undefined,
				cardPreset: undefined,
				zoneSpacing: undefined,
				zoneScale: undefined,
				clipartBadge: undefined,
				cardRect: undefined,
				cardScale: undefined,
				cardHidden: undefined,
				...meta?.defaultLook,
			};
			if (meta?.defaultSlots)
				next = {
					...next,
					...applyTemplateDefaultSlots(next, meta.defaultSlots),
				};
			return { ...next, ...markCustomNodesUnplaced(next) };
		});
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
