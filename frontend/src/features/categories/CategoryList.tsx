import {
  Activity,
  Book,
  Briefcase,
  Car,
  Coffee,
  Gift,
  Heart,
  Home,
  LucideIcon,
  Music,
  ShoppingBag,
  Tag,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { Category } from '../../types/api';
import { CATEGORY_TYPE_LABELS } from '../../utils/format';

const ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  'shopping-bag': ShoppingBag,
  car: Car,
  home: Home,
  heart: Heart,
  gift: Gift,
  wallet: Wallet,
  briefcase: Briefcase,
  music: Music,
  book: Book,
  activity: Activity,
  tag: Tag,
};

interface CategoryListProps {
  categories: Category[];
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

/** Danh sách danh mục kèm biểu tượng lucide và màu sắc nhận diện. */
export function CategoryList({ categories, onEdit, onDelete }: CategoryListProps) {
  return (
    <ul className="category-list">
      {categories.map((category) => {
        const Icon = ICON_MAP[category.icon] ?? Tag;
        return (
          <li key={category.id} className="category-item card">
            <div className="category-main">
              <span
                className="category-icon"
                style={{
                  color: category.color,
                  backgroundColor: `${category.color}1A`,
                }}
                role="img"
                aria-label={`Biểu tượng ${category.name}`}
              >
                <Icon size={20} aria-hidden="true" />
              </span>
              <div>
                <div className="category-name">{category.name}</div>
                <div className="category-meta">
                  <span
                    className={`badge badge-${category.type}`}
                  >
                    {CATEGORY_TYPE_LABELS[category.type]}
                  </span>
                  <span
                    className="color-swatch"
                    style={{ backgroundColor: category.color }}
                    data-testid={`category-color-${category.id}`}
                    title={category.color}
                  />
                  <span className="color-code">{category.color}</span>
                </div>
              </div>
            </div>
            <div className="row-actions">
              <button
                type="button"
                className="btn btn-small btn-secondary"
                aria-label={`Sửa danh mục ${category.name}`}
                onClick={() => onEdit(category)}
              >
                Sửa
              </button>
              <button
                type="button"
                className="btn btn-small btn-danger"
                aria-label={`Xóa danh mục ${category.name}`}
                onClick={() => onDelete(category)}
              >
                Xóa
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
