/**
 * ブルスク興業株式会社 法人向け解体LP — Interactive Scripts
 *
 * 主な機能：
 * 1. ご担当者区分に応じた任意項目（期限・予定日）の出し分け
 * 2. 複数ファイルアップロードの選択プレビュー・個別削除
 * 3. フォーム送信（ダミー処理：本番送信先の差し替え箇所を明記）
 * 4. スマホ追従CTAボタンの表示制御（フォーム表示中は自動で非表示）
 * 5. お悩みカードからのフォーム区分プリセット遷移
 */

document.addEventListener("DOMContentLoaded", () => {
  initRoleSwitcher();
  initFileUploader();
  initEstimateForm();
  initMobileStickyCta();
  initPainCardLinks();
});

/* ==========================================================================
   1. 担当者区分（売却・仲介 / 仕入れ・購入検討 / 施設・総務）による任意項目の出し分け
   ========================================================================== */
function initRoleSwitcher() {
  const roleRadios = document.querySelectorAll('input[name="inquiry_role"]');
  const dynamicLabel = document.getElementById("dynamic-date-label");
  const dynamicInput = document.getElementById("dynamic-date-input");
  const dynamicHelp = document.getElementById("dynamic-date-help");

  if (!roleRadios.length || !dynamicLabel || !dynamicInput) return;

  const ROLE_CONFIG = {
    "売却・仲介のご担当": {
      label: "引渡し予定日",
      placeholder: "例：2026年9月末ごろ／未定",
      help: "更地でのお引渡し目標時期がお決まりでしたらご記入ください。",
    },
    "仕入れ・購入検討のご担当": {
      label: "購入判断の期限",
      placeholder: "例：今週金曜まで／○月○日の決済判断前",
      help: "買付や社内稟議の期限がある場合はお知らせください。",
    },
    "施設・総務のご担当": {
      label: "閉鎖・退去の予定日",
      placeholder: "例：2026年8月末に閉店予定／すでに閉鎖済み",
      help: "現在の稼働状況や退去予定時期が分かればご記入ください。",
    },
  };

  function updateDynamicField(roleValue) {
    const config = ROLE_CONFIG[roleValue] || ROLE_CONFIG["売却・仲介のご担当"];
    dynamicLabel.textContent = config.label;
    dynamicInput.placeholder = config.placeholder;
    dynamicInput.setAttribute("data-field-label", config.label);
    if (dynamicHelp) {
      dynamicHelp.textContent = config.help;
    }
  }

  roleRadios.forEach((radio) => {
    radio.addEventListener("change", (event) => {
      if (event.target.checked) {
        updateDynamicField(event.target.value);
      }
    });
  });

  const checkedRadio = document.querySelector('input[name="inquiry_role"]:checked');
  if (checkedRadio) {
    updateDynamicField(checkedRadio.value);
  }
}

/* ==========================================================================
   2. 複数ファイルアップロードのリスト表示・個別削除
   ========================================================================== */
function initFileUploader() {
  const fileInput = document.getElementById("attachments");
  const fileList = document.getElementById("file-list");
  if (!fileInput || !fileList) return;

  let selectedFiles = [];

  function syncInputFiles() {
    if (typeof DataTransfer === "undefined") return;
    const dt = new DataTransfer();
    selectedFiles.forEach((file) => dt.items.add(file));
    fileInput.files = dt.files;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function renderFileList() {
    fileList.innerHTML = "";
    if (selectedFiles.length === 0) {
      fileList.classList.add("hidden");
      return;
    }

    fileList.classList.remove("hidden");
    selectedFiles.forEach((file, index) => {
      const li = document.createElement("li");
      li.className =
        "flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm";

      const info = document.createElement("span");
      info.className = "truncate text-slate-700";
      info.textContent = `${file.name}（${formatBytes(file.size)}）`;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className =
        "shrink-0 rounded px-2 py-0.5 text-xs font-bold text-slate-600 hover:bg-slate-200 hover:text-slate-900";
      removeBtn.setAttribute("aria-label", `${file.name}を削除`);
      removeBtn.textContent = "削除";
      removeBtn.addEventListener("click", () => {
        selectedFiles.splice(index, 1);
        syncInputFiles();
        renderFileList();
      });

      li.appendChild(info);
      li.appendChild(removeBtn);
      fileList.appendChild(li);
    });
  }

  fileInput.addEventListener("change", () => {
    const newlyAdded = Array.from(fileInput.files || []);
    newlyAdded.forEach((file) => {
      const duplicate = selectedFiles.some(
        (existing) => existing.name === file.name && existing.size === file.size
      );
      if (!duplicate) {
        selectedFiles.push(file);
      }
    });
    syncInputFiles();
    renderFileList();
  });
}

/* ==========================================================================
   3. 概算見積フォーム バリデーション & ダミー送信処理
   ========================================================================== */
function initEstimateForm() {
  const form = document.getElementById("estimate-request-form");
  const errorSummary = document.getElementById("form-error-summary");
  const successBox = document.getElementById("form-success-message");
  const submitBtn = document.getElementById("form-submit-btn");

  if (!form || !successBox) return;

  // 入力時に個別エラー状態を解除
  form.querySelectorAll("input, select, textarea").forEach((field) => {
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") {
        field.removeAttribute("aria-invalid");
      }
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    // 必須項目チェック
    const requiredFields = Array.from(form.querySelectorAll("[required]"));
    const invalidFields = [];

    requiredFields.forEach((field) => {
      const isValid =
        field.type === "checkbox"
          ? field.checked
          : field.checkValidity() && field.value.trim() !== "";

      if (!isValid) {
        field.setAttribute("aria-invalid", "true");
        invalidFields.push(field);
      } else {
        field.removeAttribute("aria-invalid");
      }
    });

    if (invalidFields.length > 0) {
      if (errorSummary) {
        errorSummary.classList.remove("hidden");
        errorSummary.textContent =
          "未入力または形式に誤りのある必須項目があります。赤枠の項目をご確認のうえ再度送信してください。";
      }
      invalidFields[0].focus();
      return;
    }

    if (errorSummary) {
      errorSummary.classList.add("hidden");
      errorSummary.textContent = "";
    }

    // 送信中の二重クリック防止
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "送信中...";
    }

    const formData = new FormData(form);

    /* ========================================================================
       【本番差し替え箇所】フォーム送信先エンドポイント
       送信先が決まったら、以下のダミー処理を削除し、fetch() で実サーバーまたは
       フォームサービス（例：自社API、Formspree、HubSpot、Google Forms等）へ送信してください。

       例：
       const response = await fetch("https://example.com/api/estimate", {
         method: "POST",
         body: formData,
       });
       if (!response.ok) {
         throw new Error("送信に失敗しました");
       }
       ======================================================================== */
    try {
      // ダミー送信（擬似的な通信待機）
      await new Promise((resolve) => setTimeout(resolve, 450));

      // 計測イベント発火用フック（GTM / GA4導入時はここまたは data-cta 属性で計測）
      window.dispatchEvent(
        new CustomEvent("brusk:estimate_submit", {
          detail: {
            role: formData.get("inquiry_role"),
          },
        })
      );

      // 送信完了画面を表示
      form.classList.add("hidden");
      successBox.classList.remove("hidden");
      successBox.focus();
      successBox.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
      if (errorSummary) {
        errorSummary.classList.remove("hidden");
        errorSummary.textContent =
          "送信中にエラーが発生しました。恐れ入りますが、時間をおいて再度お試しいただくか、お電話（045-958-2515）までご連絡ください。";
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "この内容で概算見積りを相談する";
      }
    }
  });
}

/* ==========================================================================
   4. スマホ追従CTAの表示制御（フォームが画面内にある間は非表示）
   ========================================================================== */
function initMobileStickyCta() {
  const stickyCta = document.getElementById("sticky-cta");
  const formSection = document.getElementById("estimate-form");
  const heroSection = document.getElementById("hero");

  if (!stickyCta || !formSection) return;

  let isFormVisible = false;
  let isHeroVisible = true;

  function updateVisibility() {
    if (isFormVisible || isHeroVisible) {
      stickyCta.classList.add("is-hidden");
      stickyCta.setAttribute("aria-hidden", "true");
    } else {
      stickyCta.classList.remove("is-hidden");
      stickyCta.setAttribute("aria-hidden", "false");
    }
  }

  if ("IntersectionObserver" in window) {
    const formObserver = new IntersectionObserver(
      (entries) => {
        isFormVisible = entries.some((entry) => entry.isIntersecting);
        updateVisibility();
      },
      { threshold: 0.08 }
    );
    formObserver.observe(formSection);

    if (heroSection) {
      const heroObserver = new IntersectionObserver(
        (entries) => {
          isHeroVisible = entries.some((entry) => entry.isIntersecting);
          updateVisibility();
        },
        { threshold: 0.15 }
      );
      heroObserver.observe(heroSection);
    }
  } else {
    stickyCta.classList.remove("is-hidden");
  }
}

/* ==========================================================================
   5. お悩みカードのクリックで該当する担当者区分をフォームに自動選択
   ========================================================================== */
function initPainCardLinks() {
  const links = document.querySelectorAll("[data-select-role]");
  links.forEach((link) => {
    link.addEventListener("click", () => {
      const targetRole = link.getAttribute("data-select-role");
      if (!targetRole) return;
      const radio = document.querySelector(
        `input[name="inquiry_role"][value="${targetRole}"]`
      );
      if (radio) {
        radio.checked = true;
        radio.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  });
}
