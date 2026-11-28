export function AdminModal() {
  return (
    <dialog id="adminModal" aria-labelledby="adminModalTitle">
      <div class="dlg-h">
        <h3 id="adminModalTitle">更新快捷指令发布页</h3>
        <button type="button" class="dlg-close" id="closeAdminBtn" aria-label="关闭">
          ×
        </button>
      </div>
      <form class="form-grid" id="adminForm">
        <div class="hint-box" id="adminHint" />
        <div class="form-2">
          <label>
            快捷指令名称
            <input class="input" name="name" required maxLength={60} />
          </label>
          <label>
            更新日期
            <input class="input" name="updatedAt" required maxLength={32} />
          </label>
        </div>
        <div class="form-2">
          <label>
            版本号 (version)
            <input class="input" name="version" required maxLength={30} />
          </label>
          <label>
            构建号 (build 整数)
            <input class="input" name="build" type="number" min={1} required />
          </label>
        </div>
        <label>
          iCloud 快捷指令链接
          <input class="input" name="icloudUrl" type="url" required />
        </label>
        <label>
          副标题
          <input class="input" name="subtitle" required maxLength={140} />
        </label>
        <label>
          特性亮点（最多 3 项：标题 / 副标题 / 标签）
          <div class="hl-group">
            <input class="input" name="h0t" required />
            <input class="input" name="h0s" required />
            <input class="input" name="h0b" placeholder="NEW" />
          </div>
          <div class="hl-group">
            <input class="input" name="h1t" required />
            <input class="input" name="h1s" required />
            <input class="input" name="h1b" placeholder="NEW" />
          </div>
          <div class="hl-group">
            <input class="input" name="h2t" required />
            <input class="input" name="h2s" required />
            <input class="input" name="h2b" placeholder="可选" />
          </div>
        </label>
        <label>
          更新要点（每行一条）
          <textarea name="notes" rows={4} required />
        </label>
        <label>
          管理口令 (ADMIN_TOKEN)
          <input
            class="input"
            name="adminToken"
            type="password"
            placeholder="输入 .env 中的 ADMIN_TOKEN"
            required
          />
        </label>
        <div class="status-line" id="adminStatus" />
        <button type="submit" class="btn btn-primary" id="saveAdminBtn">
          保存并立即生效
        </button>
      </form>
    </dialog>
  )
}
