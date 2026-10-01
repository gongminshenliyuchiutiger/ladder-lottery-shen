document.addEventListener('DOMContentLoaded', () => {
    // Basic DOM Elements
    const setupSection = document.getElementById('setup-section');
    const ladderSection = document.getElementById('ladder-section');
    const playerCountInput = document.getElementById('player-count');
    const prizeCountInput = document.getElementById('prize-count');
    const playerEntries = document.getElementById('player-entries');
    const prizeEntries = document.getElementById('prize-entries');
    
    // Ladder Display Elements
    const ladderStage = document.getElementById('ladder-stage');
    const topAvatars = document.getElementById('top-avatars');
    const ladderSvg = document.getElementById('ladder-svg');
    const bottomResults = document.getElementById('bottom-results');
    const statusIndicator = document.getElementById('status-indicator');

    // Batch & JSON Elements
    const btnApplyBatch = document.getElementById('btn-apply-batch');
    const btnExportJson = document.getElementById('btn-export-json');
    const btnImportJson = document.getElementById('btn-import-json');
    const jsonFileInput = document.getElementById('json-file-input');
    const batchPlayersInput = document.getElementById('batch-players-input');
    const batchPrizesInput = document.getElementById('batch-prizes-input');

    // Mascot Elements
    const mascot = document.getElementById('mascot-container');

    // Toggle Elements
    const btnToggleEdit = document.getElementById('btn-toggle-edit');
    const editDetailsContainer = document.getElementById('edit-details-container');

    // Theme Toggle Logic
    const themeBtn = document.getElementById('theme-btn');
    const body = document.body;
    
    // Check for saved theme, default to dark
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        body.classList.add('light-mode');
        themeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    } else {
        body.classList.remove('light-mode');
        themeBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    }

    themeBtn.onclick = () => {
        const isLight = body.classList.toggle('light-mode');
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
        themeBtn.innerHTML = isLight 
            ? '<i class="fa-solid fa-sun"></i>' 
            : '<i class="fa-solid fa-moon"></i>';
        
        // Update status for accessibility/feedback
        statusIndicator.textContent = isLight ? "已切換至明亮模式" : "已切換至深色模式";
    };

    // --- Background Decorations Generation ---
    const bgDecor = document.getElementById('bg-decorations');
    const iconTypes = ['fa-bridge', 'fa-stairs', 'fa-grip-lines', 'fa-bars'];
    for (let i = 0; i < 20; i++) {
        const icon = document.createElement('i');
        icon.className = `fa-solid ${iconTypes[Math.floor(Math.random() * iconTypes.length)]} floating-icon`;
        const size = Math.random() * 40 + 20;
        icon.style.fontSize = `${size}px`;
        icon.style.left = `${Math.random() * 100}%`;
        icon.style.top = `${Math.random() * 100}%`;
        icon.style.setProperty('--float-duration', `${Math.random() * 4 + 4}s`);
        icon.style.animationDelay = `${Math.random() * 5}s`;
        bgDecor.appendChild(icon);
    }

    btnToggleEdit.onclick = () => {
        const isCollapsed = editDetailsContainer.classList.toggle('collapsed');
        btnToggleEdit.innerHTML = isCollapsed 
            ? '<i class="fa-solid fa-chevron-down"></i> 顯示名單批次編輯' 
            : '<i class="fa-solid fa-chevron-up"></i> 隱藏名單批次編輯';

        // 展開時若批次框為空，自動載入當前詳細名單
        if (!isCollapsed) {
            if (!batchPlayersInput.value.trim()) {
                const currentPlayers = Array.from(playerEntries.querySelectorAll('input')).map(i => i.value);
                if (currentPlayers.length) batchPlayersInput.value = currentPlayers.join('\n');
            }
            if (!batchPrizesInput.value.trim()) {
                const currentPrizes = Array.from(prizeEntries.querySelectorAll('input')).map(i => i.value);
                if (currentPrizes.length) batchPrizesInput.value = currentPrizes.join('\n');
            }
        }
    };

    let players = [], prizes = [], ladderData = { columns: 0, rows: 20, bars: [] }, ladderOutcomes = [];
    let isTracingAll = false, lotteryHistory = [], currentCw = 0;

    const SVG_NS = "http://www.w3.org/2000/svg";

    // --- Initialization & Entry Management ---
    function updateEntries() {
        const pc = parseInt(playerCountInput.value) || 2;
        const prizeC = parseInt(prizeCountInput.value) || 1;
        
        // 暫存現有的參與者與獎項名稱，避免更新數量時被重置清空
        const existingPlayers = Array.from(playerEntries.querySelectorAll('input')).map(i => i.value);
        const existingPrizes = Array.from(prizeEntries.querySelectorAll('input')).map(i => i.value);

        playerEntries.innerHTML = ''; prizeEntries.innerHTML = '';
        for (let i = 0; i < pc; i++) {
            const val = existingPlayers[i] !== undefined ? existingPlayers[i] : `參與者 ${i+1}`;
            playerEntries.innerHTML += `<div class="entry-item"><span>${i+1}</span><input type="text" value="${val}"></div>`;
        }
        for (let i = 0; i < prizeC; i++) {
            const val = existingPrizes[i] !== undefined ? existingPrizes[i] : `獎項 ${String.fromCharCode(65 + i)}`;
            prizeEntries.innerHTML += `<div class="entry-item"><span>${i+1}</span><input type="text" value="${val}"></div>`;
        }
    }

    [playerCountInput, prizeCountInput].forEach(el => el.addEventListener('input', updateEntries));
    updateEntries();

    // --- Batch & JSON Management ---
    btnApplyBatch.onclick = () => {
        const pLines = batchPlayersInput.value.trim().split('\n').map(l => l.trim()).filter(l => l);
        const prLines = batchPrizesInput.value.trim().split('\n').map(l => l.trim()).filter(l => l);

        if (!pLines.length && !prLines.length) {
            alert('請先在參與者名單或獎項清單中輸入內容！');
            return;
        }

        // 先設定數量
        if (pLines.length) {
            playerCountInput.value = pLines.length;
        }
        if (prLines.length) {
            prizeCountInput.value = prLines.length;
        }

        // 僅執行一次 DOM 更新，防止重複重繪導致已賦值的資料被清空
        updateEntries();

        // 將批次名單與獎項賦值
        if (pLines.length) {
            const inputs = playerEntries.querySelectorAll('input');
            pLines.forEach((name, i) => { if (inputs[i]) inputs[i].value = name; });
        }
        if (prLines.length) {
            const inputs = prizeEntries.querySelectorAll('input');
            prLines.forEach((name, i) => { if (inputs[i]) inputs[i].value = name; });
        }

        // 成功反饋效果
        const originalHtml = btnApplyBatch.innerHTML;
        btnApplyBatch.innerHTML = '<i class="fa-solid fa-check"></i> 已成功同步！';
        btnApplyBatch.style.borderColor = '#00d2ff';
        btnApplyBatch.style.boxShadow = '0 0 15px rgba(0, 210, 255, 0.4)';
        setTimeout(() => {
            btnApplyBatch.innerHTML = originalHtml;
            btnApplyBatch.style.borderColor = '';
            btnApplyBatch.style.boxShadow = '';
        }, 1500);
    };

    btnExportJson.onclick = () => {
        const data = {
            players: Array.from(playerEntries.querySelectorAll('input')).map(i => i.value),
            prizes: Array.from(prizeEntries.querySelectorAll('input')).map(i => i.value)
        };
        saveFile(JSON.stringify(data, null, 2), getFname('json'), 'application/json');
    };

    btnImportJson.onclick = () => {
        if (jsonFileInput) {
            jsonFileInput.value = '';
            jsonFileInput.click();
        }
    };

    if (jsonFileInput) {
        jsonFileInput.onchange = e => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = event => {
                try {
                    const data = JSON.parse(event.target.result);
                    const hasPlayers = Array.isArray(data.players) && data.players.length > 0;
                    const hasPrizes = Array.isArray(data.prizes) && data.prizes.length > 0;

                    if (!hasPlayers && !hasPrizes) {
                        alert('導入失敗：JSON 檔案中找不到有效的 players 或 prizes 清單！');
                        return;
                    }

                    // 1. 同步更新計數
                    if (hasPlayers) {
                        playerCountInput.value = data.players.length;
                    }
                    if (hasPrizes) {
                        prizeCountInput.value = data.prizes.length;
                    }

                    // 2. 僅執行一次 DOM 更新
                    updateEntries();

                    // 3. 填入詳細編輯清單，並同步至批次文字框
                    if (hasPlayers) {
                        const inputs = playerEntries.querySelectorAll('input');
                        data.players.forEach((p, i) => { if (inputs[i]) inputs[i].value = p; });
                        batchPlayersInput.value = data.players.join('\n');
                    }
                    if (hasPrizes) {
                        const inputs = prizeEntries.querySelectorAll('input');
                        data.prizes.forEach((p, i) => { if (inputs[i]) inputs[i].value = p; });
                        batchPrizesInput.value = data.prizes.join('\n');
                    }

                    // 4. 按鈕即時反饋
                    const originalHtml = btnImportJson.innerHTML;
                    btnImportJson.innerHTML = '<i class="fa-solid fa-check"></i> 導入成功！';
                    btnImportJson.style.borderColor = '#00d2ff';
                    btnImportJson.style.color = '#00d2ff';
                    btnImportJson.style.boxShadow = '0 0 15px rgba(0, 210, 255, 0.4)';
                    setTimeout(() => {
                        btnImportJson.innerHTML = originalHtml;
                        btnImportJson.style.borderColor = '';
                        btnImportJson.style.color = '';
                        btnImportJson.style.boxShadow = '';
                    }, 1500);

                } catch (err) {
                    alert('導入失敗：無法解析 JSON 檔案，請確認格式正確！\n錯誤訊息：' + err.message);
                }
            };
            reader.onerror = () => {
                alert('讀取檔案失敗，請再試一次！');
            };
            reader.readAsText(file);
        };
    }

    function saveFile(content, filename, type) {
        const blob = new Blob([content], {type});
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    }

    // --- Ladder Processing ---
    document.getElementById('btn-generate').onclick = () => {
        players = Array.from(playerEntries.querySelectorAll('input')).map(i => i.value);
        prizes = Array.from(prizeEntries.querySelectorAll('input')).map(i => i.value);
        generateLadder();
    };

    function generateLadder() {
        const colCount = players.length;
        ladderData = { columns: colCount, rows: 18, bars: [] };
        
        for (let r = 1; r < ladderData.rows; r++) {
            for (let c = 0; c < colCount - 1; c++) {
                if (Math.random() > 0.6) {
                    ladderData.bars.push({ col: c, level: r / ladderData.rows });
                    c++;
                }
            }
        }
        
        const shuffledPrizes = [...prizes];
        while (shuffledPrizes.length < colCount) shuffledPrizes.push('沒中');
        for (let i = shuffledPrizes.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledPrizes[i], shuffledPrizes[j]] = [shuffledPrizes[j], shuffledPrizes[i]];
        }
        ladderOutcomes = shuffledPrizes;
        ladderData.bars.sort((a,b) => a.level - b.level);

        setupSection.classList.add('hidden');
        ladderSection.classList.remove('hidden');
        lotteryHistory = []; isTracingAll = false;
        requestAnimationFrame(drawLadder);
    }

    function drawLadder() {
        const parentW = ladderSection.clientWidth - 40;
        currentCw = Math.floor(Math.max(100, Math.min(130, parentW / ladderData.columns)));
        const totalW = currentCw * ladderData.columns;
        const h = 450; 

        ladderStage.style.width = `${totalW}px`;
        topAvatars.style.width = `${totalW}px`;
        ladderSvg.style.width = `${totalW}px`;
        bottomResults.style.width = `${totalW}px`;
        
        ladderSvg.setAttribute('width', totalW);
        ladderSvg.setAttribute('height', h);
        
        topAvatars.innerHTML = ''; ladderSvg.innerHTML = ''; bottomResults.innerHTML = '';

        players.forEach((p, i) => {
            const avatar = document.createElement('div');
            avatar.className = 'avatar-container';
            avatar.id = `avatar-container-${i}`;
            avatar.style.width = `${currentCw}px`;
            const icons = ['fa-user-ninja', 'fa-user-astronaut', 'fa-user-tie', 'fa-user-graduate', 'fa-user-secret', 'fa-user-doctor'];
            avatar.innerHTML = `<div class="avatar-circle"><i class="fa-solid ${icons[i % 6]}"></i></div><span>${p}</span>`;
            avatar.onclick = () => { if (!isTracingAll) trace(i); };
            topAvatars.appendChild(avatar);

            const vLine = document.createElementNS(SVG_NS, "line");
            vLine.setAttribute("x1", (i + 0.5) * currentCw); vLine.setAttribute("y1", 0);
            vLine.setAttribute("x2", (i + 0.5) * currentCw); vLine.setAttribute("y2", h);
            vLine.setAttribute("class", "ladder-line");
            ladderSvg.appendChild(vLine);
        });

        ladderData.bars.forEach(b => {
            const bar = document.createElementNS(SVG_NS, "line");
            bar.setAttribute("x1", (b.col + 0.5) * currentCw); bar.setAttribute("y1", b.level * h);
            bar.setAttribute("x2", (b.col + 1.5) * currentCw); bar.setAttribute("y2", b.level * h);
            bar.setAttribute("class", "horizontal-bar");
            ladderSvg.appendChild(bar);
        });

        ladderOutcomes.forEach((res, i) => {
            const resBox = document.createElement('div');
            resBox.className = 'result-container';
            resBox.style.width = `${currentCw}px`;
            const isWin = res !== '沒中';
            resBox.innerHTML = `
                <div class="result-circle" id="result-circle-${i}">${isWin ? '<i class="fa-solid fa-crown"></i>' : '<i class="fa-solid fa-xmark"></i>'}</div>
                <span>${res}</span>
                <div class="result-name-label" id="result-label-${i}"></div>
            `;
            bottomResults.appendChild(resBox);
        });
    }

    async function trace(idx, silent = false) {
        const existing = document.getElementById(`path-trace-${idx}`);
        if (existing) existing.remove();

        const av = document.getElementById(`avatar-container-${idx}`);
        if (av) av.classList.add('active-focus');
        statusIndicator.textContent = `正在為 ${players[idx]} 尋找命運...`;

        const cw = currentCw;
        const h = 450;
        let cCol = idx;
        const pts = [{ x: (cCol + 0.5) * cw, y: 0 }];

        [...ladderData.bars].forEach(b => {
            const y = b.level * h;
            if (b.col === cCol) {
                pts.push({ x: (cCol + 0.5) * cw, y });
                cCol++;
                pts.push({ x: (cCol + 0.5) * cw, y });
            } else if (b.col === cCol - 1) {
                pts.push({ x: (cCol + 0.5) * cw, y });
                cCol--;
                pts.push({ x: (cCol + 0.5) * cw, y });
            }
        });
        pts.push({ x: (cCol + 0.5) * cw, y: h });

        const path = document.createElementNS(SVG_NS, "path");
        const d = pts.map((p, i) => `${i===0?'M':'L'} ${p.x} ${p.y}`).join(' ');
        path.setAttribute("d", d);
        path.setAttribute("id", `path-trace-${idx}`);
        path.setAttribute("class", "path-trace");
        path.style.stroke = ['#00d2ff', '#ff0055', '#ffff00', '#00ffcc', '#ff00ff', '#ffffff'][idx % 6];
        ladderSvg.appendChild(path);

        const len = path.getTotalLength();
        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = len;
        path.getBoundingClientRect(); 
        path.style.transition = 'stroke-dashoffset 2s ease-in-out';
        path.style.strokeDashoffset = '0';

        if (!silent) {
            setTimeout(() => {
                if (av) av.classList.remove('active-focus');
                const pName = players[idx];
                const pPrize = ladderOutcomes[cCol];
                const isWin = pPrize !== '沒中';
                
                const circle = document.getElementById(`result-circle-${cCol}`);
                const label = document.getElementById(`result-label-${cCol}`);
                if (circle) circle.classList.add(isWin ? 'active-winner' : 'active-loser');
                if (label) {
                    label.textContent = pName;
                    label.className = `result-name-label ${isWin ? 'win' : 'lose'}`;
                }
                lotteryHistory.push({ '參與者': pName, '抽籤結果': pPrize });
                statusIndicator.textContent = `${pName} 的結果是：${pPrize}`;
            }, 2000);
        }
        return cCol;
    }

    document.getElementById('btn-run-all').onclick = async () => {
        if (isTracingAll) return;
        isTracingAll = true;
        for (let i = 0; i < players.length; i++) {
            trace(i, false);
            await new Promise(r => setTimeout(r, 400));
        }
    };

    document.getElementById('btn-reset').onclick = () => {
        ladderSection.classList.add('hidden');
        setupSection.classList.remove('hidden');
    };
    document.getElementById('btn-rerun').onclick = () => generateLadder();

    // --- Repositive Draggable Mascot ---
    let isDragging = false, currentX, currentY, initialX, initialY, xOffset = 0, yOffset = 0;

    // Load saved mascot position
    const savedX = localStorage.getItem('mascotX');
    const savedY = localStorage.getItem('mascotY');
    if (savedX && savedY) {
        xOffset = parseFloat(savedX);
        yOffset = parseFloat(savedY);
        mascot.style.transform = `translate3d(${xOffset}px, ${yOffset}px, 0)`;
    }

    mascot.addEventListener("touchstart", dragStart, false);
    mascot.addEventListener("touchend", dragEnd, false);
    mascot.addEventListener("touchmove", drag, false);
    mascot.addEventListener("mousedown", dragStart, false);
    mascot.addEventListener("mouseup", dragEnd, false);
    mascot.addEventListener("mousemove", drag, false);

    function dragStart(e) {
        if (e.type === "touchstart") {
            initialX = e.touches[0].clientX - xOffset;
            initialY = e.touches[0].clientY - yOffset;
        } else {
            initialX = e.clientX - xOffset;
            initialY = e.clientY - yOffset;
        }
        if (e.target === mascot || mascot.contains(e.target)) isDragging = true;
    }

    function dragEnd() {
        initialX = currentX;
        initialY = currentY;
        isDragging = false;
        
        // Save position
        if (currentX !== undefined && currentY !== undefined) {
            localStorage.setItem('mascotX', currentX);
            localStorage.setItem('mascotY', currentY);
        }
    }

    function drag(e) {
        if (isDragging) {
            e.preventDefault();
            if (e.type === "touchmove") {
                currentX = e.touches[0].clientX - initialX;
                currentY = e.touches[0].clientY - initialY;
            } else {
                currentX = e.clientX - initialX;
                currentY = e.clientY - initialY;
            }
            xOffset = currentX;
            yOffset = currentY;
            mascot.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        }
    }

    function getFname(ext) {
        const now = new Date();
        const ts = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;
        return `ladder-lottery(${ts}).${ext}`;
    }

    document.getElementById('btn-export-excel').onclick = () => {
        if (!lotteryHistory.length) return alert('請先開始至少一次抽籤！');
        const ws = XLSX.utils.json_to_sheet(lotteryHistory);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "History");
        XLSX.writeFile(wb, getFname('xlsx'));
    };
    document.getElementById('btn-export-img').onclick = () => {
        const bgColor = body.classList.contains('light-mode') ? '#f8f9fa' : '#0c0c0e';
        html2canvas(document.querySelector(".ladder-scroll-container"), { backgroundColor: bgColor, scale: 2, useCORS: true }).then(canvas => {
            const a = document.createElement('a'); a.href = canvas.toDataURL(); a.download = getFname('png'); a.click();
        });
    };
    document.getElementById('btn-export-word').onclick = () => {
        if (!lotteryHistory.length) return alert('請先開始至少一次抽籤！');
        let html = `<h2 style='text-align:center;'>抽籤記錄清單</h2><table border='1' style='width:100%;border-collapse:collapse;text-align:center;'><tr><th>序號</th><th>參與者</th><th>結果</th></tr>`;
        lotteryHistory.forEach((r, i) => { html += `<tr><td>${i+1}</td><td>${r.參與者}</td><td>${r.抽籤結果}</td></tr>`; });
        const blob = new Blob([`<html><head><meta charset='utf-8'></head><body>${html}</table></body></html>`], {type: 'application/msword'});
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = getFname('doc'); a.click();
    };
});
