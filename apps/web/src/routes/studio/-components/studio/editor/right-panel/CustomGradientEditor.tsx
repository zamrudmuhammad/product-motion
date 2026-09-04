import type { MouseEvent as ReactMouseEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { GradientBar } from "./GradientBar";
import { GradientStopList } from "./GradientStopList";
import { type GradientType, GradientTypeSelect } from "./GradientTypeSelect";
import {
	buildGradientCss,
	type GradientStop,
	interpolateColor,
	resolveSlot,
} from "./gradient-helpers";

export function CustomGradientEditor({
	onCssChange,
	onStructuredChange,
}: {
	onCssChange?: (css: string) => void;
	onStructuredChange?: (g: {
		gradientType: GradientType;
		angle: number;
		stops: GradientStop[];
	}) => void;
}) {
	const [type, setType] = useState<GradientType>("linear");
	const [angle, setAngle] = useState(90);
	const [stops, setStops] = useState<GradientStop[]>([
		{ id: "1", pos: 0, color: "#3A3A3C", opacity: 100 },
		{ id: "2", pos: 100, color: "#8E8E93", opacity: 100 },
	]);
	const [selectedId, setSelectedId] = useState<string>("1");

	const barRef = useRef<HTMLDivElement>(null);
	const draggingId = useRef<string | null>(null);
	const justDragged = useRef(false);
	const stopsRef = useRef(stops);
	const typeRef = useRef(type);
	const angleRef = useRef(angle);

	useEffect(() => {
		stopsRef.current = stops;
	}, [stops]);
	useEffect(() => {
		typeRef.current = type;
	}, [type]);
	useEffect(() => {
		angleRef.current = angle;
	}, [angle]);

	const sorted = [...stops].sort((a, b) => a.pos - b.pos);
	const gradientCss = buildGradientCss(type, angle, stops);

	const emit = (t: GradientType, a: number, s: GradientStop[]) => {
		onCssChange?.(buildGradientCss(t, a, s));
		onStructuredChange?.({ gradientType: t, angle: a, stops: s });
	};
	// Stable ref so the window-level drag listeners subscribe once.
	const emitRef = useRef(emit);
	useEffect(() => {
		emitRef.current = emit;
	});

	const updateStop = (id: string, patch: Partial<GradientStop>) => {
		const next = stops.map((s) => (s.id === id ? { ...s, ...patch } : s));
		setStops(next);
		emit(type, angle, next);
	};

	const addStop = (posPercent?: number) => {
		const existing = stops.map((s) => s.pos);
		const existingSet = new Set(existing);
		let newPos: number;

		if (posPercent !== undefined) {
			newPos = resolveSlot(Math.round(posPercent / 10) * 10, existing);
		} else {
			const candidates = [10, 20, 30, 40, 50, 60, 70, 80, 90];
			const free = candidates.find((c) => !existingSet.has(c));
			newPos = free !== undefined ? free : resolveSlot(50, existing);
		}

		const calculatedColor = interpolateColor(newPos, stops);
		const newId = String(Date.now());
		const newStop: GradientStop = {
			id: newId,
			pos: newPos,
			color: calculatedColor,
			opacity: 100,
		};
		const next = [...stops, newStop];
		setStops(next);
		setSelectedId(newId);
		emit(type, angle, next);
	};

	const removeStop = (id: string) => {
		if (stops.length <= 2) return;
		const next = stops.filter((s) => s.id !== id);
		setStops(next);
		if (selectedId === id) {
			setSelectedId(next[0]?.id || "");
		}
		emit(type, angle, next);
	};

	const reverseStops = () => {
		const next = stops.map((s) => ({ ...s, pos: 100 - s.pos }));
		setStops(next);
		emit(type, angle, next);
	};

	const rotateAngle = () => {
		const next = (angle + 45) % 360;
		setAngle(next);
		emit(type, next, stops);
	};

	const handleTypeChange = (nextType: GradientType) => {
		setType(nextType);
		emit(nextType, angle, stops);
	};

	useEffect(() => {
		const handleMove = (e: MouseEvent) => {
			if (!draggingId.current || !barRef.current) return;
			justDragged.current = true;
			const rect = barRef.current.getBoundingClientRect();
			const raw = ((e.clientX - rect.left) / rect.width) * 100;
			const snapped = Math.round(raw / 10) * 10;
			const clamped = Math.max(5, Math.min(95, snapped));
			const others: number[] = [];
			for (const s of stopsRef.current) {
				if (s.id !== draggingId.current) others.push(s.pos);
			}
			const targetPos = resolveSlot(clamped, others);

			const next = stopsRef.current.map((s) =>
				s.id === draggingId.current ? { ...s, pos: targetPos } : s,
			);
			setStops(next);
			emitRef.current(typeRef.current, angleRef.current, next);
		};

		const handleUp = () => {
			if (draggingId.current) {
				draggingId.current = null;
				document.body.style.userSelect = "";
				setTimeout(() => {
					justDragged.current = false;
				}, 80);
			}
		};

		window.addEventListener("mousemove", handleMove);
		window.addEventListener("mouseup", handleUp);
		return () => {
			window.removeEventListener("mousemove", handleMove);
			window.removeEventListener("mouseup", handleUp);
		};
	}, []);

	const onBarClick = (e: ReactMouseEvent<HTMLElement>) => {
		if (justDragged.current) return;
		if ((e.target as HTMLElement).closest("[data-thumb]")) return;
		if (!barRef.current) return;
		const rect = barRef.current.getBoundingClientRect();
		const raw = ((e.clientX - rect.left) / rect.width) * 100;
		addStop(raw);
	};

	const onThumbMouseDown = (id: string) => {
		draggingId.current = id;
		document.body.style.userSelect = "none";
	};

	const onThumbClick = (id: string) => {
		setSelectedId(id);
	};

	return (
		<div className="space-y-3 pt-1">
			<GradientTypeSelect
				type={type}
				angle={angle}
				onTypeChange={handleTypeChange}
				onRotate={rotateAngle}
				onReverse={reverseStops}
				onAddStop={() => addStop()}
			/>

			<GradientBar
				barRef={barRef}
				gradientCss={gradientCss}
				sortedStops={sorted}
				selectedId={selectedId}
				onBarClick={onBarClick}
				onThumbMouseDown={onThumbMouseDown}
				onThumbClick={onThumbClick}
				setSelectedId={setSelectedId}
			/>

			<GradientStopList
				stops={stops}
				sortedStops={sorted}
				selectedId={selectedId}
				onSelectStop={setSelectedId}
				onUpdateStop={updateStop}
				onRemoveStop={removeStop}
			/>
		</div>
	);
}
