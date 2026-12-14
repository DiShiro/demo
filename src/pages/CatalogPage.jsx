import { useEffect, useState } from "react";
import { getCategories, getProducts } from "../services/api";
import { prepareProduct } from "../utils/catalogLogic";
import ProductCard from "../components/ProductCard";

export default function CatalogPage({ user, catalogTitle, onSelectProduct }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const data = await getCategories();
        if (!cancelled) {
          setCategories(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getProducts({
          search,
          categoryId: categoryId === "all" ? "" : categoryId,
          sort: sortBy,
        });

        if (!cancelled) {
          setProducts((Array.isArray(data) ? data : []).map(prepareProduct));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          setProducts([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, categoryId, sortBy]);

  return (
    <div>
      <div className="page-bar">
        <h1>{catalogTitle}</h1>
      </div>

      {user && (
        <div className="filters-bar">
          <input
            type="text"
            className="input"
            placeholder="Поиск по названию и описанию..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="select"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="all">Все категории</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="">Без сортировки</option>
            <option value="price_asc">Цена: по возрастанию</option>
            <option value="price_desc">Цена: по убыванию</option>
          </select>
        </div>
      )}

      {!user && (
        <div className="notice notice-info">
          <div className="notice-body">
            <span className="notice-icon">ℹ</span>
            <span>
              Гостевой режим: войдите, чтобы использовать поиск, фильтр и
              оформлять заказы.
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="notice notice-error">
          <div className="notice-body">
            <span className="notice-icon">✕</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {loading && <div className="panel">Загрузка...</div>}

      {!loading && !error && products.length === 0 && (
        <div className="panel">Товары не найдены.</div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="catalog-list">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
}