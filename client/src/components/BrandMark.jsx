function BrandMark({ size = "md" }) {
  const dimension = size === "lg" ? 44 : size === "sm" ? 36 : 40;

  return (
    <img
      src="/repathly-logo.png"
      alt="Repathly logo"
      width={dimension}
      height={dimension}
      className={`brand-logo brand-logo--${size}`}
    />
  );
}

export default BrandMark;
