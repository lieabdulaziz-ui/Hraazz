import * as React from "react";

export type MapBranch = {
    name: string;
    address: string[];
    phones: string[];
    lat: number;
    lng: number;
    highlight?: boolean;
};

type Props = {
    branches: MapBranch[];
    selectedIndex: number;
    onSelect: (i: number) => void;
};

const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";

let leafletPromise: Promise<any> | null = null;
function loadLeaflet(): Promise<any> {
    if (typeof window === "undefined") return Promise.reject(new Error("no window"));
    if ((window as any).L) return Promise.resolve((window as any).L);
    if (leafletPromise) return leafletPromise;

    if (!document.getElementById("leaflet-css")) {
        const link = document.createElement("link");
        link.id = "leaflet-css";
        link.rel = "stylesheet";
        link.href = LEAFLET_CSS;
        document.head.appendChild(link);
    }

    leafletPromise = new Promise((resolve, reject) => {
        const existing = document.getElementById("leaflet-js") as HTMLScriptElement | null;
        if (existing) {
            existing.addEventListener("load", () => resolve((window as any).L));
            existing.addEventListener("error", reject);
            return;
        }
        const script = document.createElement("script");
        script.id = "leaflet-js";
        script.src = LEAFLET_JS;
        script.async = true;
        script.onload = () => resolve((window as any).L);
        script.onerror = reject;
        document.head.appendChild(script);
    });
    return leafletPromise;
}

function buildIcon(L: any, active: boolean, highlight?: boolean) {
    const bg = active
        ? "var(--ochre-brand,#d97706)"
        : highlight
            ? "var(--lime-brand,#a3e635)"
            : "var(--emerald-brand,#059669)";
    return L.divIcon({
        className: "haraaz-pin",
        html: `<div style="position:relative;width:34px;height:42px;display:flex;align-items:flex-start;justify-content:center;">
      <div style="
        width:34px;height:34px;border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        background:${bg};
        border:2px solid var(--jade,#064e3b);
        box-shadow:0 3px 0 0 var(--jade,#064e3b);
        display:flex;align-items:center;justify-content:center;
      ">
        <span style="transform:rotate(45deg);font-size:14px;color:#fff;font-weight:900;">☕</span>
      </div>
    </div>`,
        iconSize: [34, 42],
        iconAnchor: [17, 38],
    });
}

export default function BranchesMap({ branches, selectedIndex, onSelect }: Props) {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const mapRef = React.useRef<any>(null);
    const markersRef = React.useRef<any[]>([]);
    const LRef = React.useRef<any>(null);

    React.useEffect(() => {
        let cancelled = false;
        loadLeaflet()
            .then((L) => {
                if (cancelled || !containerRef.current) return;
                LRef.current = L;

                const map = L.map(containerRef.current, {
                    center: [
                        branches.reduce((s, b) => s + b.lat, 0) / branches.length,
                        branches.reduce((s, b) => s + b.lng, 0) / branches.length,
                    ],
                    zoom: 13,
                    scrollWheelZoom: false,
                });
                mapRef.current = map;

                L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                    attribution: "© OpenStreetMap",
                    maxZoom: 19,
                }).addTo(map);

                branches.forEach((b, i) => {
                    const marker = L.marker([b.lat, b.lng], {
                        icon: buildIcon(L, i === selectedIndex, b.highlight),
                    }).addTo(map);
                    marker.bindTooltip(b.name, { direction: "top", offset: [0, -32] });
                    marker.on("click", () => onSelect(i));
                    markersRef.current.push(marker);
                });

                if (branches.length > 1) {
                    map.fitBounds(branches.map((b) => [b.lat, b.lng]), { padding: [40, 40] });
                }
            })
            .catch((e) => console.error("Leaflet load failed", e));

        return () => {
            cancelled = true;
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
            markersRef.current = [];
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    React.useEffect(() => {
        const L = LRef.current;
        const map = mapRef.current;
        if (!L || !map) return;
        markersRef.current.forEach((m, i) => {
            m.setIcon(buildIcon(L, i === selectedIndex, branches[i].highlight));
        });
        const sel = branches[selectedIndex];
        if (sel) map.flyTo([sel.lat, sel.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
    }, [selectedIndex, branches]);

    return <div ref={containerRef} className="h-[420px] w-full" />;
}
