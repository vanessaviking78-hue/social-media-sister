// War Within A Breath band info page, served at /warwithinabreath.
// The page itself is a standalone HTML file in public/html/warwithinabreath/.
export default function Ratm() {
  return (
    <iframe
      src={`${import.meta.env.BASE_URL}html/warwithinabreath/index.html`}
      title="War Within A Breath band info for socials and promotion"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: 0, background: "#000" }}
    />
  );
}
