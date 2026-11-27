// 처음 설치할 때 들어가는 기본 운동 목록
// [부위, 이름, 옵션]  옵션: inc=증량폭(kg), bw=맨몸 운동, sec=횟수 대신 초
export const SEED_EXERCISES = [
  ['chest', '벤치프레스'],
  ['chest', '인클라인 벤치프레스'],
  ['chest', '덤벨 벤치프레스', { inc: 2 }],
  ['chest', '인클라인 덤벨프레스', { inc: 2 }],
  ['chest', '체스트 프레스 머신'],
  ['chest', '펙덱 플라이'],
  ['chest', '케이블 크로스오버'],
  ['chest', '딥스', { bw: true }],
  ['chest', '푸시업', { bw: true }],
  ['chest', 'Assisted DIP', { inc: 5 }],

  ['back', '데드리프트', { inc: 5 }],
  ['back', '랫풀다운'],
  ['back', '풀업', { bw: true }],
  ['back', '바벨 로우'],
  ['back', '덤벨 로우', { inc: 2 }],
  ['back', '시티드 케이블 로우'],
  ['back', '티바 로우'],
  ['back', '백 익스텐션', { bw: true }],
  ['back', 'Assisted Chin-up', { inc: 5 }],

  ['legs', '스쿼트', { inc: 5 }],
  ['legs', '레그 프레스', { inc: 5 }],
  ['legs', '루마니안 데드리프트'],
  ['legs', '런지', { inc: 2 }],
  ['legs', '불가리안 스플릿 스쿼트', { inc: 2 }],
  ['legs', '레그 익스텐션'],
  ['legs', '레그 컬'],
  ['legs', '힙 쓰러스트', { inc: 5 }],
  ['legs', '카프 레이즈'],

  ['shoulders', '오버헤드 프레스'],
  ['shoulders', '덤벨 숄더 프레스', { inc: 2 }],
  ['shoulders', '사이드 레터럴 레이즈', { inc: 1 }],
  ['shoulders', '프론트 레이즈', { inc: 1 }],
  ['shoulders', '리어 델트 플라이', { inc: 1 }],
  ['shoulders', '페이스 풀'],

  ['arms', '바벨 컬'],
  ['arms', '덤벨 컬', { inc: 1 }],
  ['arms', '해머 컬', { inc: 1 }],
  ['arms', '케이블 푸시다운'],
  ['arms', '오버헤드 트라이셉스 익스텐션'],
  ['arms', '라잉 트라이셉스 익스텐션'],
  ['arms', '프리처 컬'],

  ['core', '플랭크', { bw: true, sec: true }],
  ['core', '크런치', { bw: true }],
  ['core', '행잉 레그 레이즈', { bw: true }],
  ['core', '케이블 크런치'],
  ['core', '러시안 트위스트', { bw: true }],
  ['core', '앱 롤아웃', { bw: true }],
];

// 나중에 추가된 기본 운동: 이미 쓰고 있는 기기(옛 데이터베이스)에도 없으면 넣어 줍니다.
export const ADDED_EXERCISES = [
  ['chest', 'Assisted DIP', { inc: 5 }],
  ['back', 'Assisted Chin-up', { inc: 5 }],
];
