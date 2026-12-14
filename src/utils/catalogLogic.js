export function hasOrdersInPreviousMonth(productId, orders, today = new Date()) {
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const targetYear = prevMonthDate.getFullYear();
  const targetMonth = prevMonthDate.getMonth();

  return orders.some((order) => {
    const orderDate = new Date(order.order_date);
    const samePrevMonth =
      orderDate.getFullYear() === targetYear &&
      orderDate.getMonth() === targetMonth;
    if (!samePrevMonth) {
      return false;
    }
    return order.items.some((item) => item.product_id === productId);
  });
}

export function enrichProduct(product, categories, orders) {
  const totalStock = product.variants.reduce((sum, v) => sum + v.quantity, 0);
  const hasPrevOrders = hasOrdersInPreviousMonth(product.id, orders);
  const discountPercent = hasPrevOrders ? 0 : 25;
  const discountedPrice = Math.round(
    product.base_price * (1 - discountPercent / 100)
  );
  const category = categories.find((c) => c.id === product.category_id);

  return {
    ...product,
    price: product.base_price,
    categoryName: category ? category.name : "Без категории",
    totalStock,
    stockLabel: totalStock > 5 ? "много" : "мало",
    isLowStock: totalStock <= 3,
    discountPercent,
    discountedPrice,
  };
}

export function getImageSrc(product) {
  if (product.image && product.image.trim() !== "") {
    return product.image;
  }
  return "/picture.png";
}