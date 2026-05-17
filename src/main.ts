import { preload, removeBackground, type Config } from '@imgly/background-removal';
import './styles.css';

type JobStatus = 'queued' | 'processing' | 'done' | 'error';

type ImageJob = {
  id: string;
  file: File;
  sourceUrl: string;
  resultUrl?: string;
  status: JobStatus;
  progress: number;
  message: string;
};

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('App root not found');
}

const config: Config = {
  publicPath: new URL('/bg-removal/', window.location.origin).href,
  model: 'isnet_quint8',
  output: {
    format: 'image/png'
  },
  progress: (_key, current, total) => {
    const percent = total > 0 ? Math.round((current / total) * 100) : 0;
    updateGlobalProgress(percent);
  }
};

let jobs: ImageJob[] = [];
let selectedId: string | null = null;
let isProcessing = false;

app.innerHTML = `
  <section class="shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="mark">AI</div>
        <div>
          <h1>Image Crop</h1>
          <p>ローカルAI背景透過PNG</p>
        </div>
      </div>

      <label class="drop-zone" id="dropZone">
        <input id="fileInput" type="file" accept="image/png,image/jpeg,image/webp,image/bmp" multiple />
        <span class="drop-title">画像をドロップ</span>
        <span class="drop-text">またはクリックして選択</span>
      </label>

      <div class="controls">
        <button id="processButton" class="primary" disabled>背景を透過</button>
        <button id="clearButton" class="secondary" disabled>クリア</button>
      </div>

      <div class="model-panel">
        <span class="label">AIモデル</span>
        <strong>ISNet quantized</strong>
        <p>推論はブラウザ内で実行され、画像はサーバーへ送信されません。</p>
        <div class="progress-track" aria-hidden="true">
          <div id="globalProgress" class="progress-bar"></div>
        </div>
      </div>

      <div id="jobList" class="job-list"></div>
    </aside>

    <section class="workspace">
      <div class="toolbar">
        <div>
          <span class="eyebrow">Preview</span>
          <h2 id="previewTitle">画像を追加してください</h2>
        </div>
        <a id="downloadButton" class="download disabled" aria-disabled="true">PNGを保存</a>
      </div>

      <div id="preview" class="preview empty">
        <div class="empty-state">
          <span>PNG / JPG / WebP / BMP</span>
        </div>
      </div>
    </section>
  </section>
`;

const dropZone = requiredElement<HTMLLabelElement>('#dropZone');
const fileInput = requiredElement<HTMLInputElement>('#fileInput');
const processButton = requiredElement<HTMLButtonElement>('#processButton');
const clearButton = requiredElement<HTMLButtonElement>('#clearButton');
const jobList = requiredElement<HTMLDivElement>('#jobList');
const preview = requiredElement<HTMLDivElement>('#preview');
const previewTitle = requiredElement<HTMLHeadingElement>('#previewTitle');
const downloadButton = requiredElement<HTMLAnchorElement>('#downloadButton');
const globalProgress = requiredElement<HTMLDivElement>('#globalProgress');

void preload(config).catch((error) => {
  console.warn('AI model preload failed. It will retry when processing starts.', error);
});

fileInput.addEventListener('change', () => {
  if (fileInput.files) {
    addFiles([...fileInput.files]);
    fileInput.value = '';
  }
});

dropZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropZone.classList.add('dragging');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('dragging');
});

dropZone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropZone.classList.remove('dragging');
  addFiles([...(event.dataTransfer?.files ?? [])]);
});

processButton.addEventListener('click', () => {
  void processQueue();
});

clearButton.addEventListener('click', () => {
  for (const job of jobs) {
    URL.revokeObjectURL(job.sourceUrl);
    if (job.resultUrl) {
      URL.revokeObjectURL(job.resultUrl);
    }
  }

  jobs = [];
  selectedId = null;
  render();
});

function addFiles(files: File[]) {
  const imageFiles = files.filter((file) => file.type.startsWith('image/'));

  const nextJobs = imageFiles.map<ImageJob>((file) => ({
    id: crypto.randomUUID(),
    file,
    sourceUrl: URL.createObjectURL(file),
    status: 'queued',
    progress: 0,
    message: '待機中'
  }));

  jobs = [...nextJobs, ...jobs];
  selectedId = nextJobs[0]?.id ?? selectedId;
  render();
}

async function processQueue() {
  if (isProcessing) {
    return;
  }

  isProcessing = true;
  render();

  for (const job of jobs) {
    if (job.status === 'done') {
      continue;
    }

    job.status = 'processing';
    job.progress = 8;
    job.message = 'AIで背景を判定中';
    selectedId = job.id;
    render();

    try {
      const result = await removeBackground(job.file, config);
      if (job.resultUrl) {
        URL.revokeObjectURL(job.resultUrl);
      }

      job.resultUrl = URL.createObjectURL(result);
      job.status = 'done';
      job.progress = 100;
      job.message = '完了';
    } catch (error) {
      job.status = 'error';
      job.progress = 0;
      job.message = error instanceof Error ? error.message : '処理に失敗しました';
    }

    render();
  }

  isProcessing = false;
  updateGlobalProgress(0);
  render();
}

function render() {
  const selected = jobs.find((job) => job.id === selectedId) ?? jobs[0];
  selectedId = selected?.id ?? null;

  processButton.disabled = jobs.length === 0 || isProcessing;
  clearButton.disabled = jobs.length === 0 || isProcessing;

  jobList.innerHTML = jobs
    .map((job) => {
      const selectedClass = job.id === selectedId ? ' selected' : '';
      return `
        <button class="job${selectedClass}" data-id="${job.id}">
          <img src="${job.resultUrl ?? job.sourceUrl}" alt="" />
          <span>
            <strong>${escapeHtml(job.file.name)}</strong>
            <small>${job.message}</small>
          </span>
          <em>${job.status === 'processing' ? `${job.progress}%` : statusLabel(job.status)}</em>
        </button>
      `;
    })
    .join('');

  for (const button of jobList.querySelectorAll<HTMLButtonElement>('.job')) {
    button.addEventListener('click', () => {
      selectedId = button.dataset.id ?? selectedId;
      render();
    });
  }

  if (!selected) {
    previewTitle.textContent = '画像を追加してください';
    preview.className = 'preview empty';
    preview.innerHTML = '<div class="empty-state"><span>PNG / JPG / WebP / BMP</span></div>';
    setDownload(null);
    return;
  }

  previewTitle.textContent = selected.file.name;
  preview.className = `preview ${selected.status}`;
  preview.innerHTML = `
    <div class="preview-grid">
      <figure>
        <figcaption>Original</figcaption>
        <img src="${selected.sourceUrl}" alt="元画像" />
      </figure>
      <figure class="checker">
        <figcaption>Transparent PNG</figcaption>
        ${selected.resultUrl ? `<img src="${selected.resultUrl}" alt="背景透過後" />` : `<div class="placeholder">${selected.message}</div>`}
      </figure>
    </div>
  `;

  setDownload(selected.resultUrl ? { url: selected.resultUrl, fileName: outputName(selected.file.name) } : null);
}

function updateGlobalProgress(percent: number) {
  globalProgress.style.width = `${Math.max(0, Math.min(100, percent))}%`;
}

function setDownload(download: { url: string; fileName: string } | null) {
  if (!download) {
    downloadButton.classList.add('disabled');
    downloadButton.setAttribute('aria-disabled', 'true');
    downloadButton.removeAttribute('href');
    downloadButton.removeAttribute('download');
    return;
  }

  downloadButton.classList.remove('disabled');
  downloadButton.setAttribute('aria-disabled', 'false');
  downloadButton.href = download.url;
  downloadButton.download = download.fileName;
}

function statusLabel(status: JobStatus) {
  if (status === 'queued') return '待機';
  if (status === 'processing') return '処理';
  if (status === 'done') return '完了';
  return '失敗';
}

function outputName(fileName: string) {
  return fileName.replace(/\.[^.]+$/, '') + '-transparent.png';
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return entities[char];
  });
}

function requiredElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Required UI element not found: ${selector}`);
  }

  return element;
}

render();
