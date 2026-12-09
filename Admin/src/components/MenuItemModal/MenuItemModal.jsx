import { useEffect, useState } from "react";
import { CloseIcon } from "../Icons";
import "./MenuItemModal.css";

const EMOJI_CHOICES = ["🍚", "🍢", "🥘", "🍗", "🍛", "🍲", "🍖", "🥗", "🍤", "🥤"];
const CATEGORY_SUGGESTIONS = ["Rice Dishes", "Grills", "Soups", "Sides", "Drinks"];

function MenuItemModalContent({ item, onClose, onSave, onDelete }) {
  const [name, setName] = useState(item?.name || "");
  const [category, setCategory] = useState(item?.category || "Rice Dishes");
  const [price, setPrice] = useState(item ? String(item.price ?? "") : "");
  const [prepMinutes, setPrepMinutes] = useState(
    item ? String(item.prepMinutes ?? 20) : "20"
  );
  const [description, setDescription] = useState(item?.description || "");
  const [emoji, setEmoji] = useState(item?.emoji || "🍚");
  const [available, setAvailable] = useState(item ? item.available !== false : true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const isEditing = Boolean(item);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      category: category.trim() || "Rice Dishes",
      price: Number(price) || 0,
      prepMinutes: Number(prepMinutes) || 20,
      description: description.trim(),
      emoji,
      available,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="menu-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="menu-modal__header">
          <h2 id="menu-modal-title">
            {isEditing ? "Edit Menu Item" : "Add Menu Item"}
          </h2>
          <button
            type="button"
            className="menu-modal__close"
            onClick={onClose}
            aria-label="Close menu item form"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form className="menu-modal__form" onSubmit={handleSubmit}>
          <div className="menu-modal__field">
            <label>Dish Icon</label>
            <div className="menu-modal__emoji-row">
              {EMOJI_CHOICES.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  className={`menu-modal__emoji-btn${emoji === choice ? " is-selected" : ""}`}
                  onClick={() => setEmoji(choice)}
                >
                  {choice}
                </button>
              ))}
            </div>
          </div>

          <div className="menu-modal__row">
            <div className="menu-modal__field">
              <label htmlFor="dish-name">Dish Name</label>
              <input
                id="dish-name"
                type="text"
                placeholder="e.g. Jollof Rice"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>

            <div className="menu-modal__field">
              <label htmlFor="dish-category">Category</label>
              <input
                id="dish-category"
                type="text"
                list="category-suggestions"
                placeholder="e.g. Rice Dishes"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                required
              />
              <datalist id="category-suggestions">
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="menu-modal__row">
            <div className="menu-modal__field">
              <label htmlFor="dish-price">Price (₦)</label>
              <input
                id="dish-price"
                type="number"
                min="0"
                step="100"
                placeholder="3500"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required
              />
            </div>

            <div className="menu-modal__field">
              <label htmlFor="dish-prep">Prep Time (mins)</label>
              <input
                id="dish-prep"
                type="number"
                min="5"
                max="120"
                value={prepMinutes}
                onChange={(event) => setPrepMinutes(event.target.value)}
              />
            </div>
          </div>

          <div className="menu-modal__field">
            <label htmlFor="dish-description">Description</label>
            <textarea
              id="dish-description"
              rows="3"
              placeholder="Short description of the dish..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <label className="menu-modal__availability">
            <input
              type="checkbox"
              checked={available}
              onChange={(event) => setAvailable(event.target.checked)}
            />
            <span>Available for customer orders</span>
          </label>

          <div className="menu-modal__footer">
            {isEditing ? (
              confirmDelete ? (
                <div className="menu-modal__delete-confirm">
                  <span>Delete item?</span>
                  <button
                    type="button"
                    className="menu-modal__btn-danger"
                    onClick={() => {
                      onDelete(item.id);
                      onClose();
                    }}
                  >
                    Yes, delete
                  </button>
                  <button
                    type="button"
                    className="menu-modal__btn-ghost"
                    onClick={() => setConfirmDelete(false)}
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="menu-modal__btn-danger"
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete
                </button>
              )
            ) : (
              <span />
            )}

            <div className="menu-modal__actions">
              <button
                type="button"
                className="menu-modal__btn-ghost"
                onClick={onClose}
              >
                Cancel
              </button>
              <button type="submit" className="menu-modal__btn-primary">
                {isEditing ? "Save Changes" : "Add Item"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MenuItemModal({
  isOpen,
  item,
  onClose,
  onSave,
  onDelete,
}) {
  if (!isOpen) return null;

  return (
    <MenuItemModalContent
      key={item?.id || "new"}
      item={item}
      onClose={onClose}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
}
