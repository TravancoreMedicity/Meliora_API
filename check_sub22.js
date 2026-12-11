const { pool } = require('./config/database');
pool.query('SELECT quest_slno, quest_submodslno, quest_desc FROM therapy_question_master WHERE quest_submodslno = 22 ORDER BY quest_slno', (err, rows) => {
  if (err) {
    console.error(err);
  } else {
    console.log(rows);
  }
  process.exit(0);
});

