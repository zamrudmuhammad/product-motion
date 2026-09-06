import {
	type CSSProperties,
	createContext,
	type ReactNode,
	useContext,
} from "react";
import type { BaseBackground } from "../../features/shaders/types";
import { adaptColorToContrast, backgroundLuminanceFrom } from "../styling/tone";

/**
 * Carries the perceived canvas-background luminance to copy renderers.
 * Null = unknown backdrop (image background, photo overlay) → colors must
 * render raw. Nested providers override for known local backdrops (the
 * white card bar provides 1, the photo overlay provides null).
 */
const BackgroundLuminanceContext = createContext<number | null>(null);

export function BackgroundToneProvider({
	luminance,
	baseBackground,
	backgroundStyle,
	children,
}: {
	/** Explicit override: null = unknown backdrop (photo), a number = known local backdrop (white bar = 1). Undefined = derive from baseBackground/backgroundStyle. */
	luminance?: number | null;
	baseBackground?: BaseBackground | null;
	backgroundStyle?: CSSProperties | null;
	children: ReactNode;
}) {
	const value =
		luminance !== undefined
			? luminance
			: backgroundLuminanceFrom(baseBackground, backgroundStyle);
	return (
		<BackgroundLuminanceContext.Provider value={value}>
			{children}
		</BackgroundLuminanceContext.Provider>
	);
}

export function useBackgroundLuminance(): number | null {
	return useContext(BackgroundLuminanceContext);
}

/**
 * Raw user color → effective on-canvas color (identity when the backdrop is
 * unknown or the color is already readable). Never persists anything.
 */
export function useAdaptedColor(color: string | undefined): string | undefined {
	const luminance = useBackgroundLuminance();
	if (luminance == null || !color) return color;
	return adaptColorToContrast(color, luminance);
}
