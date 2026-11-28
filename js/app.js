/**
 * Musikku — Offline Music Player Application
 * Clean Modular JavaScript (IndexedDB Storage, Audio Engine, UI & Modals)
 */
'use strict';

// DOM References
const audioPlayer = document.getElementById('audio-player');
const playlistBody = document.getElementById('playlist-body');
const searchInput = document.getElementById('search-input');
const toastEl = document.getElementById('toast');
const installAppButton = document.getElementById('btn-install-app');

const inputFolder = document.getElementById('input-folder');
const inputUpload = document.getElementById('input-upload');
const inputAppIcon = document.getElementById('input-app-icon');
const inputPlaylistCover = document.getElementById('input-playlist-cover');
const inputSongCover = document.getElementById('input-song-cover');

const appIconImg = document.getElementById('app-icon-img');
const appIconDefault = document.getElementById('app-icon-default');
const dynamicFavicon = document.getElementById('dynamic-favicon');

const heroCoverImg = document.getElementById('hero-cover-img');
const heroCoverPlaceholder = document.getElementById('hero-cover-placeholder');
const heroTitleRow = document.getElementById('hero-title-row');
const heroTitleEl = document.getElementById('hero-title');
const heroEditHint = document.getElementById('hero-edit-hint');
const heroSubtitleEl = document.getElementById('hero-subtitle');
const btnHeroPlay = document.getElementById('btn-hero-play');
const btnHeroShuffle = document.getElementById('btn-hero-shuffle');
const btnClearAll = document.getElementById('btn-clear-all');

const npCoverBtn = document.getElementById('np-cover-btn');
const npCoverImg = document.getElementById('np-cover-img');
const npCoverDefault = document.getElementById('np-cover-default');
const npInfoExpand = document.getElementById('np-info-expand');
const npTitle = document.getElementById('np-title');
const npArtist = document.getElementById('np-artist');
const npEditBtn = document.getElementById('np-edit-btn');
const npLikeBtn = document.getElementById('np-like-btn');

const btnPlay = document.getElementById('btn-play');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnShuffle = document.getElementById('btn-shuffle');
const btnRepeat = document.getElementById('btn-repeat');
const progressBar = document.getElementById('progress-bar');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const btnMute = document.getElementById('btn-mute');
const iconVolOn = document.getElementById('icon-vol-on');
const iconVolOff = document.getElementById('icon-vol-off');
const volumeBar = document.getElementById('volume-bar');

// Edit Song Modal References
const editModal = document.getElementById('edit-modal');
const editModalBackdrop = document.getElementById('edit-modal-backdrop');
const btnCloseEdit = document.getElementById('btn-close-edit');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const editSongForm = document.getElementById('edit-song-form');
const editCoverPreview = document.getElementById('edit-cover-preview');
const editCoverDefault = document.getElementById('edit-cover-default');
const editCoverImg = document.getElementById('edit-cover-img');
const btnEditPickCover = document.getElementById('btn-edit-pick-cover');
const btnEditRemoveCover = document.getElementById('btn-edit-remove-cover');
const editInputTitle = document.getElementById('edit-input-title');
const editInputArtist = document.getElementById('edit-input-artist');
const editInputAlbum = document.getElementById('edit-input-album');

// Expanded Now Playing Card Modal & Vinyl References
const npModal = document.getElementById('np-modal');
const npModalBackdrop = document.getElementById('np-modal-backdrop');
const npModalBgBlur = document.getElementById('np-modal-bg-blur');
const btnCloseModal = document.getElementById('btn-close-modal');
const tabVinylView = document.getElementById('tab-vinyl-view');
const tabCoverView = document.getElementById('tab-cover-view');
const vinylStage = document.getElementById('vinyl-stage');
const vinylDisc = document.getElementById('vinyl-disc');
const vinylTonearm = document.getElementById('vinyl-tonearm');
const vinylLabelDefault = document.getElementById('vinyl-label-default');
const vinylLabelImg = document.getElementById('vinyl-label-img');
const modalArtworkBtn = document.getElementById('modal-artwork-btn');
const modalCoverDefault = document.getElementById('modal-cover-default');
const modalCoverImg = document.getElementById('modal-cover-img');
const modalDeviceLabel = document.getElementById('modal-device-label');
const modalSongTitle = document.getElementById('modal-song-title');
const modalEditBtn = document.getElementById('modal-edit-btn');
const modalSongSubtitle = document.getElementById('modal-song-subtitle');
const modalLikeBtn = document.getElementById('modal-like-btn');
const modalProgressBar = document.getElementById('modal-progress-bar');
const modalCurrentTime = document.getElementById('modal-current-time');
const modalRemainingTime = document.getElementById('modal-remaining-time');
const modalBtnShuffle = document.getElementById('modal-btn-shuffle');
const modalBtnPrev = document.getElementById('modal-btn-prev');
const modalBtnPlay = document.getElementById('modal-btn-play');
const modalIconPlay = document.getElementById('modal-icon-play');
const modalIconPause = document.getElementById('modal-icon-pause');
const modalBtnNext = document.getElementById('modal-btn-next');
const modalBtnRepeat = document.getElementById('modal-btn-repeat');
const modalBtnMute = document.getElementById('modal-btn-mute');
const modalBtnMaxVol = document.getElementById('modal-btn-maxvol');
const modalVolumeBar = document.getElementById('modal-volume-bar');

// IndexedDB Setup
const DB_NAME = 'MusikkuSpotifyOfflineDB';
const DB_VERSION = 1;
const STORE_SONGS = 'songs';
const STORE_SETTINGS = 'settings';

let allSongs = [];
let activeBlobUrls = [];
let activeId = null;
let currentFilter = 'all';
let isShuffle = false;
let repeatMode = 'off'; // 'off' | 'all' | 'one'
let isSeeking = false;
let targetSongIdForCover = null;
let editingSongId = null;
let editingDraftCover = undefined; // undefined = unchanged, null = removed, string = new dataUrl
let toastTimer = null;

function showToast(msg, type = 'success') {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.className = `toast ${type}`;
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 3800);
}

function formatTime(sec) {
  if (!isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatTimeCompact(sec) {
  if (!isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Kompres & Resize Gambar agar ringan tersimpan di IndexedDB
function processImageFile(file, maxSize = 480, asPng = false) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxSize || h > maxSize) {
          if (w > h) {
            h = Math.round((h * maxSize) / w);
            w = maxSize;
          } else {
            w = Math.round((w * maxSize) / h);
            h = maxSize;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(asPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_SONGS)) {
        db.createObjectStore(STORE_SONGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbGetAllSongs() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SONGS, 'readonly');
    const req = tx.objectStore(STORE_SONGS).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function dbPutSong(song) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SONGS, 'readwrite');
    const req = tx.objectStore(STORE_SONGS).put(song);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function dbDeleteSong(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SONGS, 'readwrite');
    const req = tx.objectStore(STORE_SONGS).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function dbClearSongs() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SONGS, 'readwrite');
    const req = tx.objectStore(STORE_SONGS).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function dbGetSetting(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const req = tx.objectStore(STORE_SETTINGS).get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : null);
    req.onerror = () => reject(req.error);
  });
}

async function dbSetSetting(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SETTINGS, 'readwrite');
    const req = tx.objectStore(STORE_SETTINGS).put({ key, value });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// ========================================================
// MODAL EDIT DETAIL LAGU (NAMA LAGU, ARTIS, ALBUM, COVER)
// ========================================================
function openEditSongModal(songId) {
  const song = allSongs.find(s => s.id === songId);
  if (!song) return;

  editingSongId = song.id;
  editingDraftCover = undefined;

  editInputTitle.value = song.title || '';
  editInputArtist.value = song.artist || '';
  editInputAlbum.value = song.album || '';

  if (song.coverDataUrl) {
    editCoverImg.src = song.coverDataUrl;
    editCoverImg.classList.remove('hidden');
    editCoverDefault.classList.add('hidden');
    btnEditRemoveCover.classList.remove('hidden');
  } else {
    editCoverImg.classList.add('hidden');
    editCoverDefault.classList.remove('hidden');
    btnEditRemoveCover.classList.add('hidden');
  }

  editModal.classList.remove('hidden');
  editModal.setAttribute('aria-hidden', 'false');
  setTimeout(() => editInputTitle.focus(), 60);
}

function closeEditSongModal() {
  editModal.classList.add('hidden');
  editModal.setAttribute('aria-hidden', 'true');
  editingSongId = null;
  editingDraftCover = undefined;
}

btnCloseEdit.addEventListener('click', closeEditSongModal);
btnCancelEdit.addEventListener('click', closeEditSongModal);
editModalBackdrop.addEventListener('click', closeEditSongModal);

btnEditPickCover.addEventListener('click', () => {
  if (!editingSongId) return;
  targetSongIdForCover = '__EDIT_MODAL__';
  inputSongCover.click();
});

editCoverPreview.addEventListener('click', () => {
  if (!editingSongId) return;
  targetSongIdForCover = '__EDIT_MODAL__';
  inputSongCover.click();
});

btnEditRemoveCover.addEventListener('click', () => {
  editingDraftCover = null;
  editCoverImg.classList.add('hidden');
  editCoverDefault.classList.remove('hidden');
  btnEditRemoveCover.classList.add('hidden');
});

editSongForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!editingSongId) return;

  const newTitle = editInputTitle.value.trim();
  if (!newTitle) {
    showToast('Nama lagu tidak boleh kosong.', 'warning');
    return;
  }

  const records = await dbGetAllSongs();
  const target = records.find(r => r.id === editingSongId);
  if (target) {
    target.title = newTitle;
    target.artist = editInputArtist.value.trim();
    target.album = editInputAlbum.value.trim();
    if (editingDraftCover !== undefined) {
      target.coverDataUrl = editingDraftCover;
    }
    await dbPutSong(target);
    await loadSongs();
    updateNowPlayingUI();
    showToast(`Detail lagu "${target.title}" berhasil disimpan!`);
  }

  closeEditSongModal();
});

// ========================================================
// EXPANDED NOW PLAYING MODAL & VINYL TURNTABLE LOGIC
// ========================================================
function setExpandedViewMode(mode) {
  if (mode === 'cover') {
    tabCoverView.classList.add('active');
    tabVinylView.classList.remove('active');
    vinylStage.classList.add('hidden');
    modalArtworkBtn.classList.remove('hidden');
  } else {
    tabVinylView.classList.add('active');
    tabCoverView.classList.remove('active');
    vinylStage.classList.remove('hidden');
    modalArtworkBtn.classList.add('hidden');
  }
}

tabVinylView.addEventListener('click', () => setExpandedViewMode('vinyl'));
tabCoverView.addEventListener('click', () => setExpandedViewMode('cover'));

function openNowPlayingModal() {
  if (!activeId) {
    showToast('Putar salah satu lagu terlebih dahulu untuk membuka piringan hitam.', 'warning');
    return;
  }
  npModal.classList.remove('hidden');
  npModal.setAttribute('aria-hidden', 'false');
}

function closeNowPlayingModal() {
  npModal.classList.add('hidden');
  npModal.setAttribute('aria-hidden', 'true');
}

npInfoExpand.addEventListener('click', openNowPlayingModal);
btnCloseModal.addEventListener('click', closeNowPlayingModal);
npModalBackdrop.addEventListener('click', closeNowPlayingModal);

vinylStage.addEventListener('click', () => {
  if (!activeId) return;
  targetSongIdForCover = activeId;
  inputSongCover.click();
});

modalArtworkBtn.addEventListener('click', () => {
  if (!activeId) return;
  targetSongIdForCover = activeId;
  inputSongCover.click();
});

modalEditBtn.addEventListener('click', () => {
  if (activeId) openEditSongModal(activeId);
});

modalSongTitle.addEventListener('click', () => {
  if (activeId) openEditSongModal(activeId);
});

modalSongSubtitle.addEventListener('click', () => {
  if (activeId) openEditSongModal(activeId);
});

// Load Custom App Icon, Playlist Cover & Title
async function loadCustomBranding() {
  const savedIcon = await dbGetSetting('appIcon');
  if (savedIcon) {
    appIconImg.src = savedIcon;
    appIconImg.classList.remove('hidden');
    appIconDefault.classList.add('hidden');
    dynamicFavicon.href = savedIcon;
  }

  const savedPlaylistCover = await dbGetSetting('playlistCover');
  if (savedPlaylistCover) {
    heroCoverImg.src = savedPlaylistCover;
    heroCoverImg.classList.remove('hidden');
    heroCoverPlaceholder.classList.add('hidden');
  }

  const savedTitle = await dbGetSetting('playlistName');
  if (savedTitle && currentFilter === 'all') {
    heroTitleEl.textContent = savedTitle;
  }
}

// Event Ganti Icon Aplikasi
document.getElementById('btn-change-app-icon').addEventListener('click', () => {
  inputAppIcon.click();
});

inputAppIcon.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const dataUrl = await processImageFile(file, 160, true);
  await dbSetSetting('appIcon', dataUrl);
  appIconImg.src = dataUrl;
  appIconImg.classList.remove('hidden');
  appIconDefault.classList.add('hidden');
  dynamicFavicon.href = dataUrl;
  showToast('Icon aplikasi berhasil diperbarui!');
  inputAppIcon.value = '';
});

// Event Ganti Foto Cover Playlist
document.getElementById('btn-change-playlist-cover').addEventListener('click', () => {
  inputPlaylistCover.click();
});

inputPlaylistCover.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const dataUrl = await processImageFile(file, 480, false);
  await dbSetSetting('playlistCover', dataUrl);
  heroCoverImg.src = dataUrl;
  heroCoverImg.classList.remove('hidden');
  heroCoverPlaceholder.classList.add('hidden');
  showToast('Foto cover playlist berhasil diganti!');
  inputPlaylistCover.value = '';
});

// Ubah Nama Playlist saat diklik
heroTitleRow.addEventListener('click', async () => {
  if (currentFilter !== 'all') return;
  const baru = prompt('Masukkan nama playlist kamu:', heroTitleEl.textContent);
  if (baru && baru.trim()) {
    heroTitleEl.textContent = baru.trim();
    await dbSetSetting('playlistName', baru.trim());
  }
});

// Event Ganti Foto Cover per Lagu
inputSongCover.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file || !targetSongIdForCover) return;
  const dataUrl = await processImageFile(file, 520, false);

  if (targetSongIdForCover === '__EDIT_MODAL__') {
    editingDraftCover = dataUrl;
    editCoverImg.src = dataUrl;
    editCoverImg.classList.remove('hidden');
    editCoverDefault.classList.add('hidden');
    btnEditRemoveCover.classList.remove('hidden');
    targetSongIdForCover = null;
    inputSongCover.value = '';
    return;
  }

  const records = await dbGetAllSongs();
  const target = records.find(r => r.id === targetSongIdForCover);
  if (target) {
    target.coverDataUrl = dataUrl;
    await dbPutSong(target);
    await loadSongs();
    updateNowPlayingUI();
    showToast(`Foto cover "${target.title}" berhasil diubah!`);
  }
  targetSongIdForCover = null;
  inputSongCover.value = '';
});

npCoverBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!activeId) return;
  targetSongIdForCover = activeId;
  inputSongCover.click();
});

// Baca durasi audio secara latar belakang
function probeAudioDuration(blobUrl) {
  return new Promise((resolve) => {
    const tempAudio = new Audio();
    tempAudio.preload = 'metadata';
    tempAudio.src = blobUrl;
    tempAudio.onloadedmetadata = () => resolve(isFinite(tempAudio.duration) ? tempAudio.duration : 0);
    tempAudio.onerror = () => resolve(0);
  });
}

function getFilteredSongs() {
  const query = searchInput.value.trim().toLocaleLowerCase();

  return allSongs.filter((song) => {
    if (currentFilter === 'liked' && !song.liked) return false;
    if (currentFilter === 'folder' && song.sourceType !== 'folder') return false;
    if (currentFilter === 'upload' && song.sourceType !== 'upload') return false;
    if (!query) return true;

    return [song.title, song.artist, song.album, song.filename]
      .some((value) => String(value || '').toLocaleLowerCase().includes(query));
  });
}

function updateCounters() {
  document.getElementById('count-all').textContent = allSongs.length;
  document.getElementById('count-liked').textContent = allSongs.filter((song) => song.liked).length;
  document.getElementById('count-folder').textContent = allSongs.filter((song) => song.sourceType === 'folder').length;
  document.getElementById('count-upload').textContent = allSongs.filter((song) => song.sourceType === 'upload').length;
  heroSubtitleEl.textContent = `${allSongs.length} lagu tersimpan di perangkat`;
  btnClearAll.classList.toggle('hidden', allSongs.length === 0);
}

function createTrackButton(className, title, icon) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.title = title;
  button.setAttribute('aria-label', title);
  button.innerHTML = icon;
  return button;
}

function renderPlaylist() {
  const songs = getFilteredSongs();
  playlistBody.textContent = '';

  if (songs.length === 0) {
    const emptyPanel = document.createElement('div');
    emptyPanel.className = 'empty-panel';
    const heading = document.createElement('h3');
    const message = document.createElement('p');

    if (allSongs.length === 0) {
      heading.textContent = 'Playlist masih kosong';
      message.textContent = 'Pilih folder lagu atau upload file audio untuk mulai mendengarkan musik.';
    } else if (searchInput.value.trim()) {
      heading.textContent = 'Lagu tidak ditemukan';
      message.textContent = 'Coba kata kunci pencarian yang lain.';
    } else {
      heading.textContent = 'Belum ada lagu di kategori ini';
      message.textContent = 'Pilih kategori lain atau tambahkan lagu ke koleksi.';
    }

    emptyPanel.append(heading, message);
    playlistBody.appendChild(emptyPanel);
    return;
  }

  songs.forEach((song, index) => {
    const row = document.createElement('div');
    row.className = 'track-row';
    row.classList.toggle('active', song.id === activeId);
    row.addEventListener('click', () => playSong(song));

    const indexCell = document.createElement('div');
    indexCell.className = 'col-index';
    if (song.id === activeId && !audioPlayer.paused) {
      indexCell.innerHTML = '<span class="eq-bars"><span></span><span></span><span></span></span>';
    } else {
      indexCell.textContent = String(index + 1);
    }
    row.appendChild(indexCell);

    const titleCell = document.createElement('div');
    titleCell.className = 'col-title';
    const thumbnail = document.createElement('div');
    thumbnail.className = 'track-thumb';
    if (song.coverDataUrl) {
      const cover = document.createElement('img');
      cover.src = song.coverDataUrl;
      cover.alt = '';
      thumbnail.appendChild(cover);
    } else {
      thumbnail.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
    }

    const coverButton = createTrackButton(
      'track-thumb-edit',
      'Ganti foto cover lagu',
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>'
    );
    coverButton.addEventListener('click', (event) => {
      event.stopPropagation();
      targetSongIdForCover = song.id;
      inputSongCover.click();
    });
    thumbnail.appendChild(coverButton);

    const metadata = document.createElement('div');
    metadata.className = 'track-meta';
    const name = document.createElement('div');
    name.className = 'track-name';
    name.textContent = song.title || song.filename || 'Lagu tanpa judul';
    const subtitle = document.createElement('div');
    subtitle.className = 'track-sub';
    subtitle.textContent = song.artist || song.album || 'Artis tidak diketahui';
    metadata.append(name, subtitle);
    titleCell.append(thumbnail, metadata);
    row.appendChild(titleCell);

    const sourceCell = document.createElement('div');
    sourceCell.className = 'source-pill';
    sourceCell.textContent = song.sourceType === 'folder' ? 'Folder' : 'Upload';
    row.appendChild(sourceCell);

    const durationCell = document.createElement('div');
    durationCell.className = 'col-duration';
    durationCell.dataset.durId = song.id;
    durationCell.textContent = formatTime(song.duration);
    row.appendChild(durationCell);

    const actions = document.createElement('div');
    actions.className = 'row-actions';
    const likeButton = createTrackButton(
      `btn-heart${song.liked ? ' liked' : ''}`,
      song.liked ? 'Hapus dari lagu disukai' : 'Sukai lagu ini',
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>'
    );
    likeButton.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleLikeSong(song.id);
    });
    const divider = document.createElement('span');
    divider.className = 'row-actions-divider';
    const editButton = createTrackButton(
      'btn-edit-track',
      'Edit detail lagu',
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>'
    );
    editButton.addEventListener('click', (event) => {
      event.stopPropagation();
      openEditSongModal(song.id);
    });
    const deleteButton = createTrackButton(
      'btn-del-track',
      'Hapus lagu dari daftar',
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>'
    );
    deleteButton.addEventListener('click', async (event) => {
      event.stopPropagation();
      if (!confirm(`Hapus "${song.title}" dari daftar lagu?`)) return;

      await dbDeleteSong(song.id);
      if (activeId === song.id) {
        audioPlayer.pause();
        audioPlayer.removeAttribute('src');
        audioPlayer.load();
        activeId = null;
        updateNowPlayingUI();
      }
      await loadSongs();
      showToast(`Lagu "${song.title}" dihapus dari daftar.`);
    });

    actions.append(likeButton, divider, editButton, deleteButton);
    row.appendChild(actions);
    playlistBody.appendChild(row);
  });
}

async function toggleLikeSong(songId) {
  const records = await dbGetAllSongs();
  const song = records.find((record) => record.id === songId);
  if (!song) return;

  song.liked = !song.liked;
  await dbPutSong(song);
  await loadSongs();
  updateNowPlayingUI();
}

async function loadSongs() {
  activeBlobUrls.forEach((u) => URL.revokeObjectURL(u));
  activeBlobUrls = [];

  const records = await dbGetAllSongs();
  records.sort((a, b) => a.title.localeCompare(b.title));

  allSongs = records
    .map((rec) => {
      const audioBlob = rec.blob instanceof Blob
        ? rec.blob
        : (rec.buffer ? new Blob([rec.buffer], { type: rec.mimeType || 'audio/mpeg' }) : null);

      if (!audioBlob) return null;

      const url = URL.createObjectURL(audioBlob);
      activeBlobUrls.push(url);
      return {
        ...rec,
        blob: audioBlob,
        src: url
      };
    })
    .filter(Boolean);

  updateCounters();
  renderPlaylist();

  for (const song of allSongs) {
    if (!song.duration) {
      const dur = await probeAudioDuration(song.src);
      if (dur > 0) {
        song.duration = dur;
        const { src, ...dbRecord } = song;
        try {
          await dbPutSong(dbRecord);
        } catch (_) {
          // Abaikan jika IndexedDB menolak pembaruan di mode terbatas
        }
        const durCell = document.querySelector(`[data-dur-id="${CSS.escape(song.id)}"]`);
        if (durCell) durCell.textContent = formatTime(dur);
      }
    }
  }
}

async function importFiles(fileList, sourceType) {
  const validFiles = Array.from(fileList).filter((f) =>
    /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name) || /^audio\//i.test(f.type)
  );

  if (validFiles.length === 0) {
    showToast('Tidak ditemukan file audio (MP3/WAV/M4A) yang valid.', 'warning');
    return;
  }

  let added = 0;
  let skipped = 0;
  let failed = 0;

  for (const file of validFiles) {
    const id = file.name.toLowerCase();
    if (allSongs.some((s) => s.id === id)) {
      skipped++;
      continue;
    }

    const title = file.name.replace(/\.[^/.]+$/, '');
    const baseRecord = {
      id,
      title,
      artist: '',
      album: '',
      filename: file.name,
      mimeType: file.type || 'audio/mpeg',
      sourceType,
      coverDataUrl: null,
      liked: false,
      duration: 0
    };

    try {
      await dbPutSong({ ...baseRecord, blob: file });
      added++;
    } catch (_) {
      try {
        const buffer = await file.arrayBuffer();
        await dbPutSong({ ...baseRecord, buffer });
        added++;
      } catch (err) {
        console.error('Gagal menyimpan audio di iOS:', file.name, err);
        failed++;
      }
    }
  }

  await loadSongs();

  if (failed > 0 && added === 0) {
    showToast('Gagal menyimpan file MP3 di iOS. Pastikan file sudah diunduh ke perangkat & bukan mode Privat.', 'warning');
  } else if (added > 0 && skipped === 0 && failed === 0) {
    showToast(`${added} lagu baru berhasil ditambahkan!`);
  } else if (added > 0) {
    showToast(`${added} lagu ditambahkan${skipped ? `, ${skipped} duplikat dilewati` : ''}${failed ? `, ${failed} gagal` : ''}.`, 'warning');
  } else {
    showToast('Semua lagu yang dipilih sudah ada di daftar putar.', 'warning');
  }
}

// Event Buttons & Inputs
document.getElementById('btn-folder').addEventListener('click', () => inputFolder.click());
inputFolder.addEventListener('change', async (e) => {
  await importFiles(e.target.files, 'folder');
  inputFolder.value = '';
});

document.getElementById('btn-upload').addEventListener('click', () => inputUpload.click());
inputUpload.addEventListener('change', async (e) => {
  await importFiles(e.target.files, 'upload');
  inputUpload.value = '';
});

btnClearAll.addEventListener('click', async () => {
  if (!confirm('Kosongkan semua daftar lagu di aplikasi? (File MP3 asli di perangkatmu tetap aman)')) return;
  await dbClearSongs();
  audioPlayer.pause();
  audioPlayer.src = '';
  activeId = null;
  closeNowPlayingModal();
  updateNowPlayingUI();
  showToast('Daftar lagu berhasil dikosongkan.');
  await loadSongs();
});

// Sidebar Filter Navigation
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', async () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;

    heroEditHint.classList.toggle('hidden', currentFilter !== 'all');
    heroTitleRow.style.cursor = currentFilter === 'all' ? 'pointer' : 'default';

    if (currentFilter === 'all') {
      const savedName = await dbGetSetting('playlistName');
      heroTitleEl.textContent = savedName || 'Koleksi Musikku';
    } else if (currentFilter === 'liked') {
      heroTitleEl.textContent = 'Lagu Disukai';
    } else if (currentFilter === 'folder') {
      heroTitleEl.textContent = 'Lagu dari Folder';
    } else if (currentFilter === 'upload') {
      heroTitleEl.textContent = 'Lagu Hasil Upload';
    }

    renderPlaylist();
  });
});

// Drag & Drop File ke Layar
window.addEventListener('dragover', (e) => {
  e.preventDefault();
  document.body.classList.add('dragging');
});

window.addEventListener('dragleave', (e) => {
  if (e.relatedTarget === null) document.body.classList.remove('dragging');
});

window.addEventListener('drop', async (e) => {
  e.preventDefault();
  document.body.classList.remove('dragging');
  if (e.dataTransfer.files.length > 0) {
    await importFiles(e.dataTransfer.files, 'upload');
  }
});

// Media Session API untuk Kontrol Lock Screen / Notifikasi HP
function updateMediaSession(song) {
  if (!('mediaSession' in navigator) || !song) return;
  const artwork = song.coverDataUrl
    ? [{ src: song.coverDataUrl, sizes: '520x520', type: 'image/jpeg' }]
    : [];
  navigator.mediaSession.metadata = new MediaMetadata({
    title: song.title,
    artist: song.artist || 'Musikku Offline',
    album: song.album || heroTitleEl.textContent || 'Koleksi Musikku',
    artwork
  });
}

if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', () => audioPlayer.play());
  navigator.mediaSession.setActionHandler('pause', () => audioPlayer.pause());
  navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
  navigator.mediaSession.setActionHandler('nexttrack', () => playNext(false));
}

// Sync Animasi Piringan Hitam & Tonearm
function syncVinylAnimation(isPlaying) {
  vinylDisc.classList.toggle('is-spinning', isPlaying);
  vinylTonearm.classList.toggle('is-playing', isPlaying);
}

// Playback Logic & Sync UI (Bottom Glass Pill + Vinyl Modal)
function updateNowPlayingUI() {
  const current = allSongs.find(s => s.id === activeId);
  if (!current) {
    npTitle.textContent = 'Belum ada lagu diputar';
    npArtist.textContent = 'Pilih lagu dari daftar putar';
    npCoverImg.classList.add('hidden');
    npCoverDefault.classList.remove('hidden');
    npLikeBtn.classList.remove('liked');

    modalSongTitle.textContent = 'Belum ada lagu';
    modalSongSubtitle.textContent = 'Pilih lagu dari daftar putar';
    modalCoverImg.classList.add('hidden');
    modalCoverDefault.classList.remove('hidden');
    vinylLabelImg.classList.add('hidden');
    vinylLabelDefault.classList.remove('hidden');
    npModalBgBlur.style.backgroundImage = 'none';
    syncVinylAnimation(false);
    return;
  }

  const subtitleText = current.artist
    ? `${current.artist} — ${current.album || heroTitleEl.textContent}`
    : `${current.album || (current.sourceType === 'folder' ? 'Folder Lokal' : 'Upload Offline')} — ${heroTitleEl.textContent}`;

  // Bottom Glass Pill Sync
  npTitle.textContent = current.title;
  npArtist.textContent = current.artist
    ? `${current.artist} • Piringan Hitam`
    : 'Klik panah atas untuk piringan hitam';

  if (current.coverDataUrl) {
    npCoverImg.src = current.coverDataUrl;
    npCoverImg.classList.remove('hidden');
    npCoverDefault.classList.add('hidden');
  } else {
    npCoverImg.classList.add('hidden');
    npCoverDefault.classList.remove('hidden');
  }

  npLikeBtn.classList.toggle('liked', !!current.liked);
  npLikeBtn.querySelector('svg').setAttribute('fill', current.liked ? 'currentColor' : 'none');

  // Expanded Modal Card + Vinyl Label Sync
  modalDeviceLabel.textContent = current.sourceType === 'folder' ? 'Musikku • Folder Lokal' : 'Musikku • Offline MP3';
  modalSongTitle.textContent = current.title;
  modalSongSubtitle.textContent = subtitleText;

  if (current.coverDataUrl) {
    modalCoverImg.src = current.coverDataUrl;
    modalCoverImg.classList.remove('hidden');
    modalCoverDefault.classList.add('hidden');

    vinylLabelImg.src = current.coverDataUrl;
    vinylLabelImg.classList.remove('hidden');
    vinylLabelDefault.classList.add('hidden');

    npModalBgBlur.style.backgroundImage = `url(${current.coverDataUrl})`;
  } else {
    modalCoverImg.classList.add('hidden');
    modalCoverDefault.classList.remove('hidden');

    vinylLabelImg.classList.add('hidden');
    vinylLabelDefault.classList.remove('hidden');

    npModalBgBlur.style.backgroundImage = 'linear-gradient(135deg, #1e293b 0%, #064e3b 50%, #090d16 100%)';
  }

  modalLikeBtn.classList.toggle('liked', !!current.liked);
  modalLikeBtn.querySelector('svg').setAttribute('fill', current.liked ? 'currentColor' : 'none');

  syncVinylAnimation(!audioPlayer.paused);
  updateMediaSession(current);
}

function playSong(song) {
  activeId = song.id;
  audioPlayer.src = song.src;
  audioPlayer.play();
  updateNowPlayingUI();
  renderPlaylist();
}

function playNext(auto = false) {
  const list = getFilteredSongs().length > 0 ? getFilteredSongs() : allSongs;
  if (list.length === 0) return;

  if (auto && repeatMode === 'one') {
    audioPlayer.currentTime = 0;
    audioPlayer.play();
    return;
  }

  const idx = list.findIndex(s => s.id === activeId);

  if (isShuffle && list.length > 1) {
    let rand;
    do {
      rand = Math.floor(Math.random() * list.length);
    } while (rand === idx);
    playSong(list[rand]);
    return;
  }

  const nextIdx = idx + 1;
  if (nextIdx < list.length) {
    playSong(list[nextIdx]);
  } else if (!auto || repeatMode === 'all') {
    playSong(list[0]);
  }
}

function playPrev() {
  const list = getFilteredSongs().length > 0 ? getFilteredSongs() : allSongs;
  if (list.length === 0) return;
  if (audioPlayer.currentTime > 3) {
    audioPlayer.currentTime = 0;
    return;
  }
  const idx = list.findIndex(s => s.id === activeId);
  playSong(list[idx <= 0 ? list.length - 1 : idx - 1]);
}

function togglePlayPause() {
  if (!audioPlayer.src) {
    const list = getFilteredSongs();
    if (list.length > 0) playSong(list[0]);
    return;
  }
  audioPlayer.paused ? audioPlayer.play() : audioPlayer.pause();
}

btnPlay.addEventListener('click', togglePlayPause);
btnHeroPlay.addEventListener('click', togglePlayPause);
modalBtnPlay.addEventListener('click', togglePlayPause);

btnNext.addEventListener('click', () => playNext(false));
modalBtnNext.addEventListener('click', () => playNext(false));

btnPrev.addEventListener('click', playPrev);
modalBtnPrev.addEventListener('click', playPrev);

npEditBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (activeId) {
    openEditSongModal(activeId);
  } else {
    showToast('Pilih atau putar lagu terlebih dahulu untuk mengedit.', 'warning');
  }
});

npLikeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (activeId) toggleLikeSong(activeId);
});
modalLikeBtn.addEventListener('click', () => {
  if (activeId) toggleLikeSong(activeId);
});

function toggleShuffle() {
  isShuffle = !isShuffle;
  btnShuffle.classList.toggle('active', isShuffle);
  btnHeroShuffle.classList.toggle('active', isShuffle);
  modalBtnShuffle.classList.toggle('active', isShuffle);
}

btnShuffle.addEventListener('click', toggleShuffle);
btnHeroShuffle.addEventListener('click', toggleShuffle);
modalBtnShuffle.addEventListener('click', toggleShuffle);

function cycleRepeatMode() {
  if (repeatMode === 'off') {
    repeatMode = 'all';
    btnRepeat.classList.add('active');
    modalBtnRepeat.classList.add('active');
    btnRepeat.title = 'Ulangi: Semua Lagu';
    showToast('Mode Ulang: Semua Lagu');
  } else if (repeatMode === 'all') {
    repeatMode = 'one';
    btnRepeat.classList.add('active');
    modalBtnRepeat.classList.add('active');
    btnRepeat.title = 'Ulangi: 1 Lagu';
    showToast('Mode Ulang: 1 Lagu Terus-menerus');
  } else {
    repeatMode = 'off';
    btnRepeat.classList.remove('active');
    modalBtnRepeat.classList.remove('active');
    btnRepeat.title = 'Ulangi: Off';
    showToast('Mode Ulang: Dimatikan');
  }
}

btnRepeat.addEventListener('click', cycleRepeatMode);
modalBtnRepeat.addEventListener('click', cycleRepeatMode);

audioPlayer.addEventListener('play', () => {
  iconPlay.classList.add('hidden');
  iconPause.classList.remove('hidden');
  modalIconPlay.classList.add('hidden');
  modalIconPause.classList.remove('hidden');
  btnHeroPlay.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
  syncVinylAnimation(true);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
  renderPlaylist();
});

audioPlayer.addEventListener('pause', () => {
  iconPlay.classList.remove('hidden');
  iconPause.classList.add('hidden');
  modalIconPlay.classList.remove('hidden');
  modalIconPause.classList.add('hidden');
  btnHeroPlay.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
  syncVinylAnimation(false);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  renderPlaylist();
});

audioPlayer.addEventListener('ended', () => playNext(true));

function syncProgressDisplays(cur, dur) {
  currentTimeEl.textContent = formatTime(cur);
  modalCurrentTime.textContent = formatTimeCompact(cur);
  if (isFinite(dur) && dur > 0) {
    durationEl.textContent = formatTime(dur);
    const rem = Math.max(0, dur - cur);
    modalRemainingTime.textContent = `-${formatTimeCompact(rem)}`;
    const pct = (cur / dur) * 100;
    progressBar.value = pct;
    modalProgressBar.value = pct;
  } else {
    durationEl.textContent = '00:00';
    modalRemainingTime.textContent = '-0:00';
  }
}

audioPlayer.addEventListener('loadedmetadata', () => {
  syncProgressDisplays(audioPlayer.currentTime, audioPlayer.duration);
});

audioPlayer.addEventListener('timeupdate', () => {
  if (isSeeking) return;
  syncProgressDisplays(audioPlayer.currentTime, audioPlayer.duration);
});

// Bottom Progress Bar Seek
progressBar.addEventListener('mousedown', () => isSeeking = true);
progressBar.addEventListener('touchstart', () => isSeeking = true);
progressBar.addEventListener('input', () => {
  if (audioPlayer.duration) {
    const previewTime = (progressBar.value / 100) * audioPlayer.duration;
    syncProgressDisplays(previewTime, audioPlayer.duration);
  }
});
progressBar.addEventListener('change', () => {
  if (audioPlayer.duration) {
    audioPlayer.currentTime = (progressBar.value / 100) * audioPlayer.duration;
  }
  isSeeking = false;
});

// Modal Progress Bar Seek
modalProgressBar.addEventListener('mousedown', () => isSeeking = true);
modalProgressBar.addEventListener('touchstart', () => isSeeking = true);
modalProgressBar.addEventListener('input', () => {
  if (audioPlayer.duration) {
    const previewTime = (modalProgressBar.value / 100) * audioPlayer.duration;
    syncProgressDisplays(previewTime, audioPlayer.duration);
  }
});
modalProgressBar.addEventListener('change', () => {
  if (audioPlayer.duration) {
    audioPlayer.currentTime = (modalProgressBar.value / 100) * audioPlayer.duration;
  }
  isSeeking = false;
});

// Volume Sync (Bottom Bar + Modal)
function setAppVolume(val) {
  const clamped = Math.max(0, Math.min(1, Number(val)));
  audioPlayer.volume = clamped;
  audioPlayer.muted = clamped === 0;
  volumeBar.value = clamped;
  modalVolumeBar.value = clamped;
  iconVolOn.classList.toggle('hidden', audioPlayer.muted);
  iconVolOff.classList.toggle('hidden', !audioPlayer.muted);
}

volumeBar.addEventListener('input', () => setAppVolume(volumeBar.value));
modalVolumeBar.addEventListener('input', () => setAppVolume(modalVolumeBar.value));

btnMute.addEventListener('click', () => {
  audioPlayer.muted = !audioPlayer.muted;
  iconVolOn.classList.toggle('hidden', audioPlayer.muted);
  iconVolOff.classList.toggle('hidden', !audioPlayer.muted);
  modalVolumeBar.value = audioPlayer.muted ? 0 : audioPlayer.volume;
});

modalBtnMute.addEventListener('click', () => setAppVolume(0));
modalBtnMaxVol.addEventListener('click', () => setAppVolume(1));

searchInput.addEventListener('input', renderPlaylist);

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement ? document.activeElement.tagName : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (e.key === 'Escape') {
    if (!editModal.classList.contains('hidden')) {
      closeEditSongModal();
      return;
    }
    if (!npModal.classList.contains('hidden')) {
      closeNowPlayingModal();
      return;
    }
  }
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlayPause();
  }
});

// Init App
(async () => {
  await loadCustomBranding();
  await loadSongs();
})();

let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installAppButton.classList.remove('hidden');
});

installAppButton.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;

  await deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installAppButton.classList.add('hidden');
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  installAppButton.classList.add('hidden');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .catch((error) => console.error('Gagal mendaftarkan service worker:', error));
  });
}
