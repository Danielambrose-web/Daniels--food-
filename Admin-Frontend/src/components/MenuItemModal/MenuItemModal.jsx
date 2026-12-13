import { useEffect, useRef, useState } from "react";
import { CloseIcon, UploadCloudIcon } from "../Icons";
import { compressImageFile } from "../../utils/imageStorage";
import "./MenuItemModal.css";

const EMOJI_CHOICES = ["🍚", "🍢", "🥘", "🍗", "🍛", "🍲", "🍖", "🥗", "🍤", "🥤"];
const CATEGORY_SUGGESTIONS = ["Rice Dishes", "Grills", "Soups", "Sides", "Drinks"];

function MenuItemModalContent({
  item,
  frequentImages = [],
  onRemoveFrequentImage,
  onClose,
  onSave,
  onDelete,
}) {
  const [name, setName] = useState(item?.name || "");
  const [category, setCategory] = useState(item?.category || "Rice Dishes");
  const [price, setPrice] = useState(item ? String(item.price ?? "") : "");
  const [prepMinutes, setPrepMinutes] = useState(
    item ? String(item.prepMinutes ?? 20) : "20"
  );
  const [description, setDescription] = useState(item?.description || "");
  const [emoji, setEmoji] = useState(item?.emoji || "🍚");
  const [image, setImage] = useState(item?.image || "");
  const [imageName, setImageName] = useState(item?.imageName || "");
  const [imageFile, setImageFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [available, setAvailable] = useState(item ? item.available !== false : true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const isEditing = Boolean(item);

  const handleSelectedFile = async (file) => {
    if (!file) return;
    setUploadError("");
    setIsProcessingImage(true);
    try {
      const { dataUrl, fileName } = await compressImageFile(file);
      setImage(dataUrl);
      setImageName(fileName);
      setImageFile(file);
    } catch (error) {
      setUploadError(error.message || "Could not process image.");
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleFileInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) handleSelectedFile(file);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) handleSelectedFile(file);
  };

  const handleSelectFrequent = (entry) => {
    setUploadError("");
    setImage(entry.src);
    setImageName(entry.name || "Saved food image");
    setImageFile(null);
  };

  const handleClearImage = () => {
    setImage("");
    setImageName("");
    setImageFile(null);
    setUploadError("");
  };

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
      image,
      imageName: imageName || name.trim(),
      imageFile,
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
          {/* Food Image Upload Space */}
          <div className="menu-modal__field">
            <div className="menu-modal__field-head">
              <label>Food Image</label>
              <span className="menu-modal__sync-hint">
                Saved locally &amp; synced to backend on save
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="menu-modal__file-input"
              onChange={handleFileInputChange}
            />

            {image ? (
              <div className="menu-modal__preview-box">
                <img
                  src={image}
                  alt={name || "Selected food preview"}
                  className="menu-modal__preview-img"
                />
                <div className="menu-modal__preview-bar">
                  <span className="menu-modal__preview-name">
                    {imageName || "Food image"}
                  </span>
                  <div className="menu-modal__preview-actions">
                    <button
                      type="button"
                      className="menu-modal__preview-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      className="menu-modal__preview-btn menu-modal__preview-btn--remove"
                      onClick={handleClearImage}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                className={`menu-modal__dropzone${isDragging ? " is-dragging" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <div className="menu-modal__dropzone-icon">
                  <UploadCloudIcon size={22} />
                </div>
                <div className="menu-modal__dropzone-title">
                  {isProcessingImage
                    ? "Processing food image..."
                    : "Click to upload or drag & drop food image"}
                </div>
                <div className="menu-modal__dropzone-sub">
                  PNG, JPG, or WEBP · Max 5 MB
                </div>
              </div>
            )}

            {uploadError && (
              <div className="menu-modal__error" role="alert">
                {uploadError}
              </div>
            )}
          </div>

          {/* Frequently Used Images */}
          <div className="menu-modal__field">
            <div className="menu-modal__field-head">
              <label>Frequently Used Images</label>
              <span className="menu-modal__count-pill">
                {frequentImages.length} saved
              </span>
            </div>

            {frequentImages.length === 0 ? (
              <div className="menu-modal__frequent-empty">
                Images you upload and save for dishes will appear here for quick reuse.
              </div>
            ) : (
              <div className="menu-modal__frequent-grid">
                {frequentImages.map((entry) => {
                  const isSelected = image === entry.src;
                  return (
                    <div
                      key={entry.id}
                      className={`menu-modal__frequent-item${isSelected ? " is-selected" : ""}`}
                    >
                      <button
                        type="button"
                        className="menu-modal__frequent-select"
                        title={entry.name || "Use this image"}
                        onClick={() => handleSelectFrequent(entry)}
                      >
                        <img src={entry.src} alt={entry.name || "Saved food"} />
                        {entry.usageCount > 1 && (
                          <span className="menu-modal__frequent-uses">
                            {entry.usageCount}×
                          </span>
                        )}
                      </button>

                      {onRemoveFrequentImage && (
                        <button
                          type="button"
                          className="menu-modal__frequent-delete"
                          aria-label={`Remove ${entry.name || "saved image"} from frequently used`}
                          onClick={() => onRemoveFrequentImage(entry.id)}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Fallback Emoji Picker (shown when no photo is selected) */}
          {!image && (
            <div className="menu-modal__field">
              <label>Fallback Icon (when no photo is uploaded)</label>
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
          )}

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
              rows="2"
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
  frequentImages,
  onRemoveFrequentImage,
  onClose,
  onSave,
  onDelete,
}) {
  if (!isOpen) return null;

  return (
    <MenuItemModalContent
      key={item?.id || "new"}
      item={item}
      frequentImages={frequentImages}
      onRemoveFrequentImage={onRemoveFrequentImage}
      onClose={onClose}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
}
