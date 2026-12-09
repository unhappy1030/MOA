// 이 파일이 하는 일: DB 준비(003 마이그레이션) 전에 새 기능을 부르면 쓰는 오류와 판별 도우미를 제공한다.

// 화면은 이 오류를 받으면 "곧 열려요" 같은 안내를 보여 주고 나머지는 정상 동작한다.
export class NotReadyError extends Error {
  constructor(feature) {
    super(`${feature} 기능은 곧 열려요.`);
    this.name = 'NotReadyError';
  }
}

// 테이블·함수·컬럼·버킷이 아직 없어서 난 오류인지
export function isMissing(error) {
  if (!error) return false;
  const code = error.code || '';
  return ['PGRST202', 'PGRST205', 'PGRST204', '42P01', '42883', '42703'].includes(code)
    || /bucket not found|could not find the (function|table)/i.test(error.message || '');
}
