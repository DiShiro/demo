import { getImageSrc, getProductTitle } from "../utils/catalogLogic";

export default function ProductCard({ product, onSelect }) {
  const cardClass = product.isLowStock
    ? "product-card low-stock"
    : "product-card";

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  const composition = product.composition || product.description || "";

  return (
    <article className={cardClass} onClick={() => onSelect(product.id)}>
      <img
        className="product-thumb"
        src={getImageSrc(product)}
        alt={product.name}
        onError={handleImageError}
      />

      <div>
        <h3 className="product-title">{getProductTitle(product)}</h3>
        <div className="product-meta">
          <span>Категория: {product.categoryName}</span>
          <span>
            Количество: {product.stockLabel} (всего {product.totalStock} шт.)
          </span>
          {composition && <span>Состав: {composition}</span>}
        </div>
      </div>

      <div className="product-price-col">
        {product.discountPercent > 0 ? (
          <>
            <span className="price-old">{product.price} ₽</span>
            <span className="price-current">{product.finalPrice} ₽</span>
            <span className="discount-badge">
              Скидка −{product.discountPercent}%
            </span>
          </>
        ) : (
          <span className="price-current">{product.finalPrice} ₽</span>
        )}
      </div>
    </article>
  );
}