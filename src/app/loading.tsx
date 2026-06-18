export default function Loading() {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      background: "#f4f6f0",
      gap: 16,
    }}>
      <div style={{
        width: 48, height: 48,
        borderRadius: 12,
        background: "#639922",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a10 10 0 0 1 0 20A10 10 0 0 1 12 2" opacity=".2"/>
          <path d="M5 3.5C7 2 9.5 1 12 1"/>
          <path d="M12 6c1.5 0 3 .5 4 1.5L12 12l-4-4.5C9 6.5 10.5 6 12 6z"/>
          <path d="M12 12v6"/>
        </svg>
      </div>
      <p style={{ margin: 0, fontFamily: "Segoe UI, sans-serif", fontSize: 14, color: "#4a6741", fontWeight: 600 }}>
        AgroVision AI — Loading…
      </p>
    </div>
  );
}
