import { useEffect, useMemo, useRef, useState } from "react";
import {
  EditSquareIcon,
  FilterIcon,
  PlusIcon,
  SearchIcon,
} from "../../components/Icons";
import MenuItemModal from "../../components/MenuItemModal/MenuItemModal";
import { useAdmin } from "../../context/useAdmin";
import { formatNaira } from "../../utils/formatters";
import "./MenuItems.css";

export default function MenuItems() {
  const {
    menuItems,
    frequentImages,
    syncNotice,
    clearSyncNotice,
    addMenuItem,
    updateMenuItem,
    toggleMenuItemAvailability,
    deleteMenuItem,
    removeFrequentImage,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [availabilityFilter, setAvailabilityFilter] = useState("All");
  const [filterOpen, setFilterOpen] = useState(false);
  const [modalState, setModalState] = useState({ open: false, item: null });
  const filterRef = useRef(null);

  useEffect(() => {
    if (!filterOpen) return undefined;
    const handleOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [filterOpen]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(menuItems.map((item) => item.category)));
    return ["All", ...unique];
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCat =
        selectedCategory === "All" || item.category === selectedCategory;
      if (!matchesCat) return false;

      if (availabilityFilter === "Available" && !item.available) return false;
      if (availabilityFilter === "Unavailable" && item.available) return false;

      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.description || "").toLowerCase().includes(query)
      );
    });
  }, [menuItems, searchQuery, selectedCategory, availabilityFilter]);

  const hasActiveFilters =
    selectedCategory !== "All" || availabilityFilter !== "All";

  const openAddModal = () => setModalState({ open: true, item: null });
  const openEditModal = (item) => setModalState({ open: true, item });
  const closeModal = () => setModalState({ open: false, item: null });

  const handleSaveItem = (formData) => {
    if (modalState.item) {
      updateMenuItem(modalState.item.id, formData);
    } else {
      addMenuItem(formData);
    }
  };

  return (
    <div className="menu-page">
      <div className="menu-toolbar">
        <div className="menu-search">
          <SearchIcon size={15} />
          <input
            type="search"
            placeholder="Search menu items..."
            aria-label="Search menu items"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        <div className="menu-toolbar__actions">
          <div className="menu-filter-wrap" ref={filterRef}>
            <button
              type="button"
              className={`menu-filter-btn${hasActiveFilters ? " is-filtered" : ""}`}
              onClick={() => setFilterOpen((prev) => !prev)}
              aria-expanded={filterOpen}
            >
              <FilterIcon size={15} />
              <span>Filter</span>
              {hasActiveFilters && <span className="menu-filter-dot" />}
            </button>

            {filterOpen && (
              <div className="menu-filter-popover" role="dialog" aria-label="Filter menu items">
                <div className="menu-filter-section">
                  <div className="menu-filter-label">Category</div>
                  <div className="menu-filter-chips">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`menu-filter-chip${selectedCategory === cat ? " is-active" : ""}`}
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="menu-filter-section">
                  <div className="menu-filter-label">Availability</div>
                  <div className="menu-filter-chips">
                    {["All", "Available", "Unavailable"].map((status) => (
                      <button
                        key={status}
                        type="button"
                        className={`menu-filter-chip${availabilityFilter === status ? " is-active" : ""}`}
                        onClick={() => setAvailabilityFilter(status)}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="menu-filter-reset"
                    onClick={() => {
                      setSelectedCategory("All");
                      setAvailabilityFilter("All");
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="menu-add-btn"
            onClick={openAddModal}
          >
            <PlusIcon size={15} />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {syncNotice && (
        <div className="menu-sync-banner" role="status">
          <span>{syncNotice}</span>
          <button
            type="button"
            className="menu-sync-banner__close"
            onClick={clearSyncNotice}
            aria-label="Dismiss status message"
          >
            ×
          </button>
        </div>
      )}

      <div className="menu-grid">
        {filteredItems.map((item) => (
          <article
            key={item.id}
            className={`dish-card${item.available ? "" : " is-unavailable"}`}
          >
            <button
              type="button"
              className="dish-card__preview"
              aria-label={`Change image for ${item.name}`}
              onClick={() => openEditModal(item)}
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.name}
                  className="dish-card__img"
                />
              ) : (
                <>
                  <span className="dish-card__emoji" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="dish-card__upload-cue">+ Upload food img</span>
                </>
              )}
            </button>

            <div className="dish-card__body">
              <h2 className="dish-card__name">{item.name}</h2>
              <p className="dish-card__category">{item.category}</p>

              <div className="dish-card__footer">
                <span className="dish-card__price">{formatNaira(item.price)}</span>

                <div className="dish-card__controls">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.available}
                    aria-label={`Toggle ${item.name} availability`}
                    className={`toggle-switch${item.available ? " is-on" : ""}`}
                    onClick={() => toggleMenuItemAvailability(item.id)}
                  >
                    <span className="toggle-switch__thumb" />
                  </button>

                  <button
                    type="button"
                    className="dish-card__edit-btn"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => openEditModal(item)}
                  >
                    <EditSquareIcon size={14} />
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}

        <button
          type="button"
          className="dish-add-card"
          onClick={openAddModal}
        >
          <span className="dish-add-card__circle">
            <PlusIcon size={18} />
          </span>
          <span className="dish-add-card__label">Add new item</span>
        </button>
      </div>

      <MenuItemModal
        isOpen={modalState.open}
        item={modalState.item}
        frequentImages={frequentImages}
        onRemoveFrequentImage={removeFrequentImage}
        onClose={closeModal}
        onSave={handleSaveItem}
        onDelete={deleteMenuItem}
      />
    </div>
  );
}
