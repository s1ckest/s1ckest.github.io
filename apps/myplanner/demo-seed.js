// Portfolio demo only: fills the local-mode database with a sample week on the first visit.
// Everything stays in the visitor's own browser (IndexedDB). Not part of the MyPlanner source.
(function () {
  var FLAG = 'myplanner-demo-seeded-v1'
  var DB = 'myplanner-local'
  if (localStorage.getItem(FLAG)) return

  function pad(n) { return String(n).padStart(2, '0') }
  function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) }
  function add(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x }
  var today = new Date(); today.setHours(0, 0, 0, 0)
  var mon = add(today, -((today.getDay() + 6) % 7))
  var D = function (i) { return key(add(mon, i)) } // 0 = Monday of this week
  var T = key(today)
  var now = new Date().toISOString()
  var id = function () { return crypto.randomUUID() }
  var base = function (o) { return Object.assign({ id: id(), user_id: null, rev: 0, deleted_at: null, created_at: now, updated_at: now }, o) }

  var cat = {
    class: base({ name: '수업', color: '#9cc5e8', sort_order: 0 }),
    work: base({ name: '과제', color: '#f2b8a0', sort_order: 1 }),
    fit: base({ name: '운동', color: '#a8d5b5', sort_order: 2 }),
    me: base({ name: '개인', color: '#d4c3f2', sort_order: 3 }),
  }
  var goalPortfolio = base({ title: '졸업 전 포트폴리오 완성', description: '케이스 스터디와 사이트 정리', kind: 'goal', color: '#a9b4f0', category_id: cat.me.id, parent_id: null, start_date: key(add(today, -40)), target_date: key(add(today, 17)), challenge_days: 30, habit_weekdays: [], archived: false, sort_order: 0 })
  var habit = base({ title: '아침 30분 운동', description: '', kind: 'habit', color: '#a8d5b5', category_id: cat.fit.id, parent_id: null, start_date: key(add(today, -28)), target_date: null, challenge_days: 30, habit_weekdays: [1, 3, 5], archived: false, sort_order: 1 })
  var challenge = base({ title: '30일 매일 20쪽 읽기', description: '', kind: 'challenge', color: '#f5d48f', category_id: cat.me.id, parent_id: null, start_date: key(add(today, -12)), target_date: null, challenge_days: 30, habit_weekdays: [], archived: false, sort_order: 2 })
  var goals = [goalPortfolio, habit, challenge]
  var milestones = [
    base({ goal_id: goalPortfolio.id, title: '케이스 스터디 3개 작성', done: true, target_date: key(add(today, -10)), sort_order: 0 }),
    base({ goal_id: goalPortfolio.id, title: '사이트 디자인 정리', done: true, target_date: key(add(today, -3)), sort_order: 1 }),
    base({ goal_id: goalPortfolio.id, title: '인턴십 10곳 지원', done: false, target_date: key(add(today, 17)), sort_order: 2 }),
  ]
  var habitDone = []
  for (var i = 1; i <= 21; i++) {
    var d = add(today, -i)
    if ([1, 3, 5].indexOf(d.getDay()) >= 0 && i !== 9) habitDone.push(base({ goal_id: habit.id, day: key(d) }))
    if (i <= 12 && i !== 5) habitDone.push(base({ goal_id: challenge.id, day: key(d) }))
  }

  var tasks = [], occ = []
  function task(title, day, o) {
    o = o || {}
    var t = base({ title: title, notes: o.notes || '', priority: o.p || 0, category_id: o.cat ? o.cat.id : null, goal_id: o.goal ? o.goal.id : null, due_date: o.due || null, recurrence: null, recurrence_start: null, excluded_days: [] })
    tasks.push(t)
    occ.push(base({ task_id: t.id, day: day, status: o.status || 'not_done', sort_order: occ.length, is_big3: !!o.big3, scheduled_min: o.at || null, reminder_at: null, completed_at: o.status === 'done' ? now : null }))
    return t
  }
  task('HCI 기말 발표 자료 만들기', T, { p: 3, cat: cat.work, big3: true, status: 'partial', due: D(2) })
  task('포트폴리오에 MyPlanner 페이지 추가', T, { p: 3, cat: cat.me, goal: goalPortfolio, big3: true })
  task('인턴십 지원서 2곳 제출', T, { p: 2, cat: cat.me, goal: goalPortfolio, big3: true })
  task('통계 과제 5장 문제 풀기', T, { p: 2, cat: cat.work, status: 'done' })
  task('헬스장 하체 운동', T, { p: 1, cat: cat.fit, status: 'done' })
  task('장보기', T, { cat: cat.me })
  task('HCI 발표 리허설', D(1), { p: 2, cat: cat.work })
  task('UX 리서치 논문 읽기', D(1), { p: 1, cat: cat.class })
  task('기말 프로젝트 제출', D(2), { p: 3, cat: cat.work, due: D(2) })
  task('통계 기말고사 공부', D(2), { p: 2, cat: cat.class })
  task('통계 기말고사', D(3), { p: 3, cat: cat.class })
  task('포트폴리오 피드백 받기', D(4), { p: 1, cat: cat.me, goal: goalPortfolio })
  task('방 정리', D(5), { cat: cat.me })
  task('다음 주 계획 세우기', D(6), { p: 1, cat: cat.me })

  var blocks = []
  function block(day, s, e, title, color, kind) {
    blocks.push(base({ day: day, start_min: s, end_min: e, kind: kind || 'plan', title: title, color: color, notes: '', task_id: null, source_plan_id: null }))
  }
  var h = function (x) { return Math.round(x * 60) }
  ;[
    [8, 8.5, '아침 운동', cat.fit.color], [9.5, 10.75, 'HCI 수업', cat.class.color], [11, 12.5, '발표 자료 만들기', cat.work.color],
    [12.5, 13.5, '점심', '#e3e3e3'], [14, 15.25, '통계 수업', cat.class.color], [15.5, 17, '포트폴리오 작업', cat.me.color], [19, 20, '지원서 쓰기', cat.me.color],
  ].forEach(function (b) { block(T, h(b[0]), h(b[1]), b[2], b[3]) })
  ;[
    [8.25, 8.75, '아침 운동', cat.fit.color], [9.5, 10.75, 'HCI 수업', cat.class.color], [11, 13, '발표 자료 만들기', cat.work.color],
    [13, 13.75, '점심', '#e3e3e3'], [14, 15.25, '통계 수업', cat.class.color],
  ].forEach(function (b) { block(T, h(b[0]), h(b[1]), b[2], b[3], 'done') })
  for (var k = 0; k < 5; k++) if (D(k) !== T) {
    block(D(k), h(9.5), h(10.75), k % 2 ? '통계 수업' : 'HCI 수업', cat.class.color)
    block(D(k), h(13), h(15), k === 2 ? '프로젝트 마무리' : '과제', cat.work.color)
  }

  var monthStart = T.slice(0, 8) + '01'
  var periodGoals = [
    base({ kind: 'day', period_start: T, title: '발표 자료 초안 끝내기', done: false, sort_order: 0 }),
    base({ kind: 'day', period_start: T, title: '7시간 이상 자기', done: false, sort_order: 1 }),
    base({ kind: 'week', period_start: D(0), title: '기말 프로젝트 마무리', done: false, sort_order: 0 }),
    base({ kind: 'week', period_start: D(0), title: '인턴십 지원 5곳', done: false, sort_order: 1 }),
    base({ kind: 'month', period_start: monthStart, title: '포트폴리오 공개하기', done: true, sort_order: 0 }),
    base({ kind: 'month', period_start: monthStart, title: '기말고사 모두 B+ 이상', done: false, sort_order: 1 }),
  ]

  var data = {
    task_categories: Object.keys(cat).map(function (k) { return cat[k] }),
    goals: goals, milestones: milestones, habit_completions: habitDone,
    tasks: tasks, task_occurrences: occ, time_blocks: blocks, period_goals: periodGoals,
  }

  function seed(db) {
    var names = Object.keys(data)
    var count = db.transaction('tasks').objectStore('tasks').count()
    count.onsuccess = function () {
      if (count.result > 0) { localStorage.setItem(FLAG, '1'); return }
      var tx = db.transaction(names, 'readwrite')
      names.forEach(function (n) { data[n].forEach(function (r) { tx.objectStore(n).put(r) }) })
      tx.oncomplete = function () { localStorage.setItem(FLAG, '1'); location.reload() }
    }
  }
  // Wait until the app has created its database, then fill it once.
  var tries = 0
  setTimeout(function wait() {
    if (++tries > 50) return
    var req = indexedDB.open(DB)
    req.onsuccess = function () {
      var db = req.result
      if (db.objectStoreNames.contains('tasks')) seed(db)
      else { db.close(); setTimeout(wait, 200) }
    }
  }, 300)
})()
