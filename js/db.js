// IndexedDB Storage Manager - Unlimited ~100MB+ for videos/images/emails
class SchoolDB {
  constructor() {
    this.dbName = 'SchoolData';
    this.version = 1;
    this.db = null;
    this.init();
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };
      request.onupgradeneeded = (e) => {
        this.db = e.target.result;
        if (!this.db.objectStoreNames.contains('videos')) {
          this.db.createObjectStore('videos', { keyPath: 'id', autoIncrement: true });
        }
        if (!this.db.objectStoreNames.contains('photos')) {
          this.db.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
        }
        if (!this.db.objectStoreNames.contains('messages')) {
          this.db.createObjectStore('messages', { keyPath: 'id', autoIncrement: true });
        }
        // Add indexes for categories
        const videoStore = this.db.transaction.objectStore('videos');
        if (!videoStore.indexNames.contains('category')) videoStore.createIndex('category', 'category');
        const photoStore = this.db.transaction.objectStore('photos');
        if (!photoStore.indexNames.contains('category')) photoStore.createIndex('category', 'category');
      };
    });
  }

  async getAll(store) {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not ready');
      const transaction = this.db.transaction([store], 'readonly');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async add(store, data) {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not ready');
      const transaction = this.db.transaction([store], 'readwrite');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.add(data);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async delete(store, id) {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not ready');
      const transaction = this.db.transaction([store], 'readwrite');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async update(store, data) {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not ready');
      const transaction = this.db.transaction([store], 'readwrite');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.put(data);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clear(store) {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not ready');
      const transaction = this.db.transaction([store], 'readwrite');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

// Auto-migration from localStorage
async function migrateLocalStorage() {
  const stores = ['videos', 'photos', 'messages'];
  for (const store of stores) {
    const localKey = store === 'messages' ? 'contactMessages' : `school${store.charAt(0).toUpperCase() + store.slice(1)}`;
    const localData = JSON.parse(localStorage.getItem(localKey) || '[]');
    if (localData.length > 0) {
      const tx = window.schoolDB.db.transaction([store], 'readwrite');
      const os = tx.objectStore(store);
      for (const item of localData) {
        await os.add({...item, migrated: true});
      }
      localStorage.removeItem(localKey); // Clear after successful migration
      console.log(`Migrated ${localData.length} items from ${localKey}`);
    }
  }
}

// Global instance
window.schoolDB = new SchoolDB();
window.schoolDB.init().then(() => migrateLocalStorage());

