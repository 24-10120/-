/**
 * 의약품 안전 복용 가이드 (고등학교 3학년 수행평가 프로젝트)
 * - 내부 데이터베이스 정의
 * - 입력 정규화 및 대소문자/공백 무관 검색 알고리즘
 * - 결과 상태별 DOM 동적 제어
 */

// 1. 약물 명칭 및 제품명 정규화 사전 (시중 약 이름 포함)
const DRUG_TRANSLATION_MAP = {
    // 케토프로펜 계열
    'ketoprofen': '케토프로펜',
    '케토프로펜': '케토프로펜',
    '케토톱': '케토프로펜',
    'ketotop': '케토프로펜',
    
    // 아스피린 계열
    'aspirin': '아스피린',
    '아스피린': '아스피린',
    
    // 에리스로마이신 계열
    'erythromycin': '에리스로마이신',
    '에리스로마이신': '에리스로마이신',
    
    // 심바스타틴 계열
    'simvastatin': '심바스타틴',
    '심바스타틴': '심바스타틴',
    
    // 실데나필 계열
    'sildenafil': '실데나필',
    '실데나필': '실데나필',
    '비아그라': '실데나필',
    'viagra': '실데나필',
    
    // 니트로글리세린 계열
    'nitroglycerin': '니트로글리세린',
    '니트로글리세린': '니트로글리세린',
    'nitroglycerine': '니트로글리세린',
    '니트로글리세린설하정': '니트로글리세린',
    'nitroglycerinsublingual': '니트로글리세린',

    // 기타 (대체 약물 등)
    'acetaminophen': '아세트아미노펜',
    '아세트아미노펜': '아세트아미노펜',
    '타이레놀': '아세트아미노펜',
    'tylenol': '아세트아미노펜',
    'azithromycin': '아지스로마이신',
    '아지스로마이신': '아지스로마이신',

    // 신규 추가 계열 및 영양제/제산제/항생제
    '종합감기약': '종합감기약',
    '오메가3': '오메가3',
    '오메가3영양제': '오메가3',
    '오메가-3': '오메가3',
    'omega3': '오메가3',
    '겔포스': '제산제',
    '제산제': '제산제',
    '항생제': '항생제',

    // 3차 신규 추가: 이부프로펜 / 항히스타민제 / 고혈압약 / 칼슘
    '이부프로펜': '이부프로펜',
    'ibuprofen': '이부프로펜',
    '이지엔6': '이부프로펜',
    '이지엔6애니': '이부프로펜',
    '이지엔6프로': '이부프로펜',
    '타이레놀이부프로펜': '이부프로펜',
    '항히스타민제': '항히스타민제',
    '비염약': '항히스타민제',
    'antihistamine': '항히스타민제',
    '고혈압약': '고혈압약',
    '고혈압약제': '고혈압약',
    'antihypertensive': '고혈압약',
    '칼슘': '칼슘',
    '칼슘영양제': '칼슘',
    '칼슘제': '칼슘',
    'calcium': '칼슘'
};

// 2. 병용 금기 데이터베이스 (실제 의학적 근거 기반)
const CONTRAINDICATION_DB = [
    {
        drugs: ['케토프로펜', '아스피린'],
        danger: '위궤양 및 위장관 출혈 위험 증가 (비스테로이드성 소염진통제(NSAIDs) 중복 복용으로 인한 위장관계 부작용 극대화)',
        alternative: '아세트아미노펜 (타이레놀 계열) - 위장 장애가 비교적 적은 해열진통제로 대체 권장'
    },
    {
        drugs: ['에리스로마이신', '심바스타틴'],
        danger: '횡문근융해증(근육 세포 괴사) 및 약물 독성 위험 증가 (마크로라이드계 항생제가 고지혈증 치료제인 스타틴 계열의 대사를 억제하여 체내 농도 급상승)',
        alternative: '아지스로마이신 (심바스타틴과 병용 시 상대적으로 대사 억제 영향이 적은 항생제군으로 대체 권장)'
    },
    {
        drugs: ['실데나필', '니트로글리세린'],
        danger: '급격한 혈압 저하 및 심혈관 쇼크 위험 (절대 금기: 혈관 확장 작용의 중복으로 인해 치명적인 저혈압을 유발할 수 있음)',
        alternative: '즉시 니트로글리세린/실데나필 중복 복용을 중단하고 담당 의사 및 전문의와 상의하십시오.'
    },
    {
        drugs: ['종합감기약', '아세트아미노펜'],
        danger: '성분 중복으로 인한 급성 간 손상 위험 (종합감기약 성분에 이미 아세트아미노펜이 상당량 함유되어 있어 타이레놀과 함께 복용 시 일일 최대 복용 허용량을 초과하여 치명적인 간 독성을 유발할 수 있음)',
        alternative: '종합감기약 복용 시에는 아세트아미노펜(타이레놀) 등 동일 계열 해열진통제의 추가 복용을 즉시 중단하십시오.'
    },
    {
        drugs: ['아스피린', '오메가3'],
        danger: '혈액 지연 및 지혈 장애 위험 증가 (아스피린과 오메가3 영양제 모두 혈액 순환을 촉진하고 혈소판 응집을 방해하는 작용이 있어, 병용 복용 시 사소한 부상에도 피가 잘 멈추지 않는 지혈 지연 증상이 심해집니다)',
        alternative: '발치, 수술, 내시경 검사 등 출혈이 예상되는 의료 조치를 받기 전후에는 반드시 오메가3와 아스피린 복용에 관해 담당 의사와 상담 후 복용을 일시 중단해야 합니다.'
    },
    {
        drugs: ['제산제', '항생제'],
        danger: '항생제 체내 흡수 차단 및 약효의 극심한 저하 (겔포스 등 제산제 성분의 다가 금속 이온(알루미늄, 마그네슐, 칼슐 등)이 퀴놀론계/테트라사이클린계 항생제 성분과 결합하여 난용성 킬레이트 복합체를 형성해 장내 흡수를 크게 억제합니다)',
        alternative: '제산제와 항생제는 동시에 드시지 말고, 항생제를 먼저 복용한 후 최소 2시간 이상의 충분한 간격을 두고 제산제를 복용하십시오.'
    },
    {
        drugs: ['이부프로펜', '아스피린'],
        danger: '아스피린의 혈전 예방 효과 급격 저하 위험 (이부프로펜이 아스피린이 혁소판에 영구적으로 결합하는 COX-1 활성 부위를 경쟁적으로 차단하여 혈전 예방 효과를 없애버립니다. ACC/AHA 지침에서 심혁관 예방 목적으로 저용량 아스피린을 복용 중인 환자는 이부프로펜과 병용해서는 안 됩니다)',
        alternative: '해열진통/소염진통제가 필요할 경우 이부프로펜 대신 아세트아미노펜(타이레놀 계열)을 대체 복용하십시오. 저용량 아스피린을 복용 중이라면 반드시 담당 의사에게 상담 후 이부프로펜 복용 여부를 결정하십시오.'
    },
    {
        drugs: ['종합감기약', '항히스타민제'],
        danger: '중추신경계 억제 성분 중복으로 인한 극심한 졸음 및 입마름 위험 (종합감기약 내에 항히스타민제 성분이 이미 포함되어 있는 경우가 많아, 비염약을 추가 복용하면 항히스타민제가 중복 투여되어 극심한 졸음, 입마름, 빈뇨, 시야흐림 등 부교감신경 차단 증상이 심해집니다)',
        alternative: '두 가지 약을 동시에 복용하지 마십시오. 종합감기약이나 비염약 중 하나만 선택하여 복용하고, 성분 중복 여부를 복용 전 약사나 의사에게 추가 확인하십시오.'
    },
    {
        drugs: ['고혈압약', '칼슘'],
        danger: '칼슘채널차단제(칼슘길항제, 암로디핀 등) 계열 고혈압약의 효능 저하 및 혈압 조절 실패 위험 (칼슘 영양제의 칼슘 이온이 세포 내 칼슘 채널에 경쟁적으로 결합하여 약물의 혈관 평활근 이완 및 혈관 확장 효과를 억제합니다)',
        alternative: '칼슘 영양제는 고혈압약 복용 후 최소 3시간 이상의 충분한 간격을 두고 복용하십시오. 혈압약 종류를 변경하거나 칼슘 복용을 계속하려면 담당 의사에게 상담하십시오.'
    }
];

// DOM 요소 참조
const drug1Input = document.getElementById('drug1Input');
const drug2Input = document.getElementById('drug2Input');
const clearDrug1Btn = document.getElementById('clearDrug1');
const clearDrug2Btn = document.getElementById('clearDrug2');
const analyzeBtn = document.getElementById('analyzeBtn');
const resultSection = document.getElementById('resultSection');
const resultPlaceholder = document.getElementById('resultPlaceholder');
const resultContent = document.getElementById('resultContent');
const resultPairTitle = document.getElementById('resultPairTitle');
const statusBadge = document.getElementById('statusBadge');
const statusIcon = document.getElementById('statusIcon');
const statusText = document.getElementById('statusText');
const dangerDetailText = document.getElementById('dangerDetailText');
const alternativeText = document.getElementById('alternativeText');

// 입력값 정규화 함수 (괄호 제거 파싱, 공백 제거, 소문자 변환 후 표준 성분명 추출)
function normalizeDrugName(name) {
    if (!name) return '';
    
    let target = name.trim();
    
    // 괄호가 포함된 경우 (예: "타이레놀 (성분: 아세트아미노펜)" 또는 "케토톱 (성분: 케토프로펜)")
    if (target.includes('(')) {
        const parts = target.split('(');
        const productName = parts[0].trim().replace(/\s+/g, '').toLowerCase();
        const innerContent = parts[1].replace(')', '').replace('성분:', '').trim().replace(/\s+/g, '').toLowerCase();
        
        // 제품명 또는 괄호 안 성분명 중 사전에 매핑된 표준 성분명이 있다면 반환
        if (DRUG_TRANSLATION_MAP[productName]) {
            return DRUG_TRANSLATION_MAP[productName];
        }
        if (DRUG_TRANSLATION_MAP[innerContent]) {
            return DRUG_TRANSLATION_MAP[innerContent];
        }
        target = productName; // 매치 안 되면 앞쪽 제품명 기준으로 매칭 시도
    } else {
        target = target.replace(/\s+/g, '').toLowerCase();
    }
    
    // 사전에 매핑된 표준 명칭이 있으면 반환, 없으면 정규화된 형태 그대로 반환
    return DRUG_TRANSLATION_MAP[target] || target;
}

// 결과 창 출력을 위해 제품명과 매핑된 성분명 정보를 함께 반환하는 헬퍼 함수
function getDrugInfoString(rawInput) {
    const trimmed = rawInput.trim();
    if (!trimmed) return '';
    
    // 이미 괄호가 포함된 입력(예: 자동완성 선택 또는 퀵 태그)이면 그대로 사용
    if (trimmed.includes('(')) {
        return trimmed;
    }
    
    const norm = normalizeDrugName(trimmed);
    const cleanRaw = trimmed.replace(/\s+/g, '').toLowerCase();
    const mappedIngredient = DRUG_TRANSLATION_MAP[cleanRaw];
    
    if (mappedIngredient) {
        // 입력명이 성분명 자체와 같다면 성분명만 표기
        if (cleanRaw === mappedIngredient.replace(/\s+/g, '').toLowerCase()) {
            return mappedIngredient;
        }
        // 제품명이라면 성분명을 함께 표기하여 교육적 효과 증대
        return `${trimmed} (성분: ${mappedIngredient})`;
    }
    return trimmed;
}

// 결과 창 제목에 태그 스타일을 적용하기 위해 HTML 문자열을 반환하는 함수
function getDrugInfoHTML(rawInput) {
    const infoStr = getDrugInfoString(rawInput);
    if (infoStr.includes('(성분:')) {
        const parts = infoStr.split('(성분:');
        const prod = parts[0].trim();
        const ing = parts[1].replace(')', '').trim();
        return `${prod} <span class="ing-tag">${ing}</span>`;
    }
    return infoStr;
}

// 입력 내용 지우기 버튼 활성화/비활성화
function toggleClearButton(input, button) {
    if (input.value.length > 0) {
        button.style.display = 'flex';
    } else {
        button.style.display = 'none';
    }
}

drug1Input.addEventListener('input', () => toggleClearButton(drug1Input, clearDrug1Btn));
drug2Input.addEventListener('input', () => toggleClearButton(drug2Input, clearDrug2Btn));

clearDrug1Btn.addEventListener('click', () => {
    drug1Input.value = '';
    clearDrug1Btn.style.display = 'none';
    drug1Input.focus();
});

clearDrug2Btn.addEventListener('click', () => {
    drug2Input.value = '';
    clearDrug2Btn.style.display = 'none';
    drug2Input.focus();
});

// 분석 핵심 알고리즘 및 UI 업데이트 트리거
function performAnalysis() {
    const rawDrug1 = drug1Input.value;
    const rawDrug2 = drug2Input.value;

    // 유효성 검사 (두 약물 모두 입력되었는지 확인)
    if (!rawDrug1.trim() || !rawDrug2.trim()) {
        alert('분석을 시작하려면 두 개의 복용 약물 이름을 모두 입력해 주세요.');
        return;
    }

    // 약물 이름 정규화 (성분명 기준 분석)
    const normDrug1 = normalizeDrugName(rawDrug1);
    const normDrug2 = normalizeDrugName(rawDrug2);

    // 같은 약물을 두 번 입력했는지 확인
    if (normDrug1 === normDrug2) {
        alert('동일한 성분의 약물을 입력하셨습니다. 분석을 위해 서로 다른 두 개의 약물을 입력해 주세요.');
        return;
    }

    // 결과 상태 클래스 초기화
    resultSection.className = 'card result-card';
    
    // 금기 조합 매칭 수행 (약물 순서와 관계없이 검색 가능하게 세트 또는 배열로 대조)
    const match = CONTRAINDICATION_DB.find(item => {
        return item.drugs.includes(normDrug1) && item.drugs.includes(normDrug2);
    });

    // 플레이스홀더 숨기고 결과 컨텐츠 노출
    resultPlaceholder.classList.add('hidden');
    resultContent.classList.remove('hidden');

    // 디스플레이용 이름 정렬 (제품명과 매핑된 성분명 표기)
    const displayDrug1HTML = getDrugInfoHTML(rawDrug1);
    const displayDrug2HTML = getDrugInfoHTML(rawDrug2);

    // 결과 제목 셋팅 (HTML 구조 적용)
    resultPairTitle.innerHTML = `${displayDrug1HTML} <i class="fa-solid fa-plus" style="font-size: 0.8em; margin: 0 4px; color: var(--text-light);"></i> ${displayDrug2HTML} 복용 가이드`;

    if (match) {
        // [금기 조합일 때]
        resultSection.classList.add('state-danger'); // 빨간색 테두리 및 연한 빨강 배경
        
        statusIcon.className = 'fa-solid fa-circle-xmark';
        statusText.textContent = '병용 금기 (위험)';
        
        // 위험 상세 강조 노출
        dangerDetailText.textContent = match.danger;
        
        // 대체 약물 정보 강조 노출
        alternativeText.textContent = match.alternative;
    } else {
        // [안전하거나 데이터에 없을 때]
        // 알려진 다른 안전한 특정 대체재 조합의 예시 처리 (예: 아세트아미노펜 + 아스피린 등은 안전 상태)
        // 여기서는 기본적으로 '초록색(안전)' 또는 '회색'을 조건부로 적용
        
        // 특정 알려진 안전한 조합은 명시적으로 안전 마크, 그 외 일반 비매칭은 회색(미확인)으로 표기하여 정확도 향상
        const isKnownSafe = (normDrug1 === '아세트아미노펜' && normDrug2 === '아스피린') || 
                            (normDrug1 === '아스피린' && normDrug2 === '아세트아미노펜');

        if (isKnownSafe) {
            resultSection.classList.add('state-safe'); // 초록색 테두리 및 연한 초록 배경
            statusIcon.className = 'fa-solid fa-circle-check';
            statusText.textContent = '병용 안전';
            dangerDetailText.textContent = '해당 조합은 병용 섭취 시 안전한 것으로 파악되었습니다. 특별히 보고된 치명적 부작용 상호작용은 없습니다.';
            alternativeText.textContent = '현재 복약 요법대로 복용 가능합니다. 단, 개별 약물의 권장 복용량과 복용 간격을 준수하십시오.';
        } else {
            resultSection.classList.add('state-neutral'); // 회색 테두리 및 연한 회색 배경
            statusIcon.className = 'fa-solid fa-circle-question';
            statusText.textContent = '미확인 / 정보 없음';
            dangerDetailText.textContent = '입력하신 조합은 현재 데이터베이스상 안전하거나 확인되지 않은 조합입니다. 데이터베이스에 병용 금기 상호작용이 등록되어 있지 않습니다.';
            alternativeText.textContent = '정확한 복약은 전문의 또는 약사와 상의하시길 바랍니다.';
        }
    }

    // 결과 확인을 편하게 하기 위해 결과 창으로 스크롤 이동
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// 분석 버튼 클릭 이벤트 등록
analyzeBtn.addEventListener('click', performAnalysis);

// 엔터 키 누를 때도 분석 실행 가능하도록 이벤트 바인딩
const pressEnterToAnalyze = (e) => {
    if (e.key === 'Enter') {
        performAnalysis();
    }
};
drug1Input.addEventListener('keydown', pressEnterToAnalyze);
drug2Input.addEventListener('keydown', pressEnterToAnalyze);

// 3. 수행평가 테스트용 추천 태그(간편 선택) 기능 구현
const tagButtons = document.querySelectorAll('.tag-pair');
tagButtons.forEach(button => {
    button.addEventListener('click', () => {
        const d1 = button.getAttribute('data-d1');
        const d2 = button.getAttribute('data-d2');

        // 입력창에 값 입력
        drug1Input.value = d1;
        drug2Input.value = d2;

        // 지우기 버튼 상태 동기화
        toggleClearButton(drug1Input, clearDrug1Btn);
        toggleClearButton(drug2Input, clearDrug2Btn);

        // 즉시 분석 트리거 실행
        performAnalysis();
    });
});
