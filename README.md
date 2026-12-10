# Adaptive Optics Observatory

실제 천문 환경과 물리 기반 적응 광학(Adaptive Optics)을 연결하는 브라우저 기반 시뮬레이터.

## 목표 기능
- 관측 위치·시간에 따른 하늘과 천체 표시
- Stellarium Web Engine 기반 천구 환경 통합(별도 라이선스·임베딩 검토 포함)
- 망원경 방위각·고도각·구경·초점거리·배율 조절
- 시간에 따라 이동하는 대기 난류 위상 화면(Frozen Flow)
- Shack–Hartmann 기울기 측정 모델
- 변형 거울 액추에이터 영향 함수 및 보정
- 복소 광학장, FFT 기반 PSF 계산
- 보정 전·후·이상적 PSF와 Strehl ratio / RMS 분석
- Interaction / Control Matrix 및 폐루프 제어
- 실험 조건 변경과 결과 내보내기

## 현재 구현 상태
이 저장소의 첫 버전은 실행 가능한 개발 기반과 교육용 수치 모델을 제공한다. 모든 모듈은 실제 관측 장비의 실측 데이터를 대체하지 않으며, 난류 스펙트럼 정규화·센서 노이즈·광학계 보정 등은 후속 검증이 필요하다. 결과를 연구용 계측값으로 해석하지 말 것.

- [x] React + TypeScript + Vite 기본 앱
- [x] 브라우저에서 계산하는 하늘 보기(태양계 천체 계산 + 밝은 별 카탈로그)
- [x] 시간·위치 및 망원경 조작 UI
- [x] Frozen-flow 형태의 난류 위상 화면 생성
- [x] Shack–Hartmann 기울기 샘플링
- [x] 가우시안 영향 함수 기반 변형 거울 보정
- [x] FFT 기반 PSF 계산
- [x] 보정 전·후·이상적 PSF 및 기본 성능 지표
- [ ] Stellarium Web Engine 정식 통합 및 상호작용 어댑터
- [ ] 정규화된 von Kármán 다층 난류와 대기 프로파일
- [ ] 캘리브레이션으로 생성하는 Interaction Matrix 및 SVD 기반 Control Matrix
- [ ] 시간 지연·센서 노이즈·포화·실제 폐루프 안정성 검증
- [ ] MCAO / GLAO 등 확장 모델
- [ ] 자동화된 물리 검증 테스트

## 실행
Node.js 20 이상 권장.

```bash
npm install
npm run dev
```

## 빌드
```bash
npm run build
npm run preview
```

## GitHub Pages
저장소 Settings → Pages → Build and deployment에서 Source를 **GitHub Actions**로 설정한다. 이후 `.github/workflows/deploy.yml`이 main 브랜치 변경을 배포한다.

Vite의 base 경로는 `/AdaptiveOptics4/`로 설정되어 있다.

## 기술 스택
- React, TypeScript, Vite
- Astronomy Engine (천체 위치 계산)
- Three.js (파면/거울 3D 시각화)
- 직접 구현한 2D radix-2 FFT
- Web Worker로 분리 가능한 계산 모듈 구조

## 과학적 가정 및 단위
- 파면 오차는 기본적으로 OPD(미터)로 취급한다.
- 위상은 `2π·OPD/λ`로 변환한다.
- PSF는 pupil 복소장에 2D FFT를 적용해 계산한다.
- 난류 화면은 현재 시각화·알고리즘 개발용 합성 모델이다. r₀, L₀를 입력받는 정규화된 Kolmogorov/von Kármán 스펙트럼 모델은 별도 검증 후 추가한다.
- DM은 반사형 거울의 광로 변화가 표면 변위의 약 2배가 되는 모델을 사용한다.
- Shack–Hartmann 센서는 서브어퍼처별 평균 기울기를 근사한다.

## 라이선스
프로젝트 코드의 라이선스는 추후 명시한다. Stellarium Web Engine을 통합할 경우 해당 프로젝트의 AGPL-3.0 및 데이터/이미지 라이선스를 별도로 준수해야 한다.
