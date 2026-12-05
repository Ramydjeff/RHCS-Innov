import { Building2, Leaf, Train } from "lucide-react";
import { useUrbanStore } from "../store/useUrbanStore";

export function BusinessCityPanel() {
  const businesses = useUrbanStore((state) => state.businesses);
  const selectAsset = useUrbanStore((state) => state.selectAsset);
  const uiLang = useUrbanStore((state) => state.uiLang);

  return (
    <div className="tab-pane">
      <div className="intel-card">
        <div className="intel-head">
          <Building2 size={12} />
          <span>
            {uiLang === "en"
              ? "BUSINESS CITY · BAB EZZOUAR"
              : uiLang === "ar"
                ? "حي الأعمال · باب الزوار"
                : "BUSINESS CITY · BAB EZZOUAR"}
          </span>
          <span className="est-pill">B2B</span>
        </div>
        <div className="micro-note">
          {uiLang === "en"
            ? "Enterprise analytics: commute flow, parking load, waste sorting & ESG score."
            : uiLang === "ar"
              ? "تحليلات الشركات: تدفق الموظفين، المواقف، فرز النفايات ومؤشر ESG."
              : "Analytique B2B : flux employés, parking, tri déchets et bilan ESG."}
        </div>
      </div>

      <div className="biz-list">
        {businesses.map((biz) => {
          const maxFlow = Math.max(...biz.hourlyFlow, 1);
          return (
            <div key={biz.id} className="biz-card">
              <div className="biz-top">
                <button
                  type="button"
                  className="incident-asset-link"
                  onClick={() => selectAsset(biz.buildingId)}
                >
                  {biz.name}
                </button>
                <span className="esg-pill">
                  <Leaf size={10} /> ESG {biz.esgScore}
                </span>
              </div>

              <div className="biz-kpis">
                <span>
                  <strong>{biz.employees}</strong>{" "}
                  {uiLang === "en" ? "staff" : uiLang === "ar" ? "موظف" : "empl."}
                </span>
                <span>
                  Parking <strong>{biz.parkingOccupancyPct}%</strong>
                </span>
                <span>
                  {uiLang === "en" ? "Sort" : uiLang === "ar" ? "فرز" : "Tri"}{" "}
                  <strong>{biz.recyclingRatePct}%</strong> ({biz.wasteKgPerDay} kg)
                </span>
              </div>

              <div className="flow-chart-wrap">
                <div
                  className="flow-bars"
                  aria-label="Flux horaire employés"
                  style={{
                    gridTemplateColumns: `repeat(${biz.hourlyFlow.length}, minmax(0, 1fr))`,
                  }}
                >
                  {biz.hourlyFlow.map((val, idx) => (
                    <span
                      key={idx}
                      title={`${8 + idx * 2}h : ${val}`}
                      style={{ height: `${Math.max(16, (val / maxFlow) * 100)}%` }}
                    />
                  ))}
                </div>
                <div className="flow-axis">
                  <span>08h</span>
                  <span>14h</span>
                  <span>22h</span>
                </div>
              </div>

              <div className="transit-chips">
                <Train size={11} />
                {biz.transitAccess.map((mode) => (
                  <span key={mode} className="transit-chip">
                    {mode}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
