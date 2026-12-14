export function getImageSrc(product) {
  const raw = product?.image;

  if (!raw || !String(raw).trim()) {
    return "/picture.png";
  }

  const value = String(raw).trim();

  if (value.startsWith("/") || value.startsWith("http")) {
    return value;
  }

  return `/images/${value}`;
}

export function getCategoryName(product) {
  return (
    product?.category?.name ||
    product?.categoryName ||
    product?.category_name ||
    "Без категории"
  );
}

export function getStockInfo(product) {
  const stock = Number(product?.stock ?? 0);

  return {
    totalStock: stock,
    stockLabel: stock > 5 ? "много" : "мало",
    isLowStock: stock <= 3,
  };
}

export function prepareProduct(product) {
  const stockInfo = getStockInfo(product);
  const price = Number(product?.price ?? product?.base_price ?? 0);
  const discountPercent = Number(product?.discountPercent ?? 0);
  const finalPrice = Number(product?.finalPrice ?? price);

  return {
    ...product,
    categoryName: getCategoryName(product),
    ...stockInfo,
    price,
    discountPercent,
    finalPrice,
  };
}

export function getProductTitle(product) {
  const manufacturer =
    product?.manufacturerName || product?.manufacturer_name || "";

  if (manufacturer) {
    return `${manufacturer} | ${product.name}`;
  }

  return product?.name || "Товар";
}