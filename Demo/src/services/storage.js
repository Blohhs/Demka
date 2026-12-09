export function loadFromStorage(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw);
    }
    return fallbackValue;
  } catch (error) {
    console.error("Ошибка при чтении localStorage:", error);
    return fallbackValue;
  }
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Ошибка при сохранении в localStorage:", error);
  }
}