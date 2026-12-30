CREATE TABLE checks(run INTEGER,batch TEXT,n INTEGER,exact INTEGER,false_pass INTEGER,false_alarm INTEGER,handoff INTEGER,missed INTEGER);
INSERT INTO checks VALUES (1, '封存题', 32, 19, 1, 1, 5, 5);
INSERT INTO checks VALUES (2, '封存题', 32, 20, 1, 0, 7, 3);
INSERT INTO checks VALUES (3, '封存题', 32, 23, 1, 0, 4, 3);
INSERT INTO checks VALUES (4, '封存题', 32, 21, 1, 0, 6, 3);
INSERT INTO checks VALUES (5, '封存题', 32, 22, 1, 0, 5, 3);
INSERT INTO checks VALUES (1, '测试案件-第二批', 33, 25, 1, 1, 3, 3);
INSERT INTO checks VALUES (2, '测试案件-第二批', 33, 23, 2, 1, 3, 4);
INSERT INTO checks VALUES (3, '测试案件-第二批', 33, 24, 1, 1, 3, 4);
INSERT INTO checks VALUES (4, '测试案件-第二批', 33, 21, 1, 1, 4, 6);
INSERT INTO checks VALUES (5, '测试案件-第二批', 33, 24, 1, 1, 3, 4);
INSERT INTO checks VALUES (1, '测试案件', 37, 31, 0, 0, 6, 0);
INSERT INTO checks VALUES (2, '测试案件', 37, 30, 0, 0, 6, 0);
INSERT INTO checks VALUES (3, '测试案件', 37, 31, 0, 0, 5, 0);
INSERT INTO checks VALUES (4, '测试案件', 37, 30, 0, 0, 7, 0);
INSERT INTO checks VALUES (5, '测试案件', 37, 32, 0, 0, 5, 0);

SELECT run, SUM(n) AS total, SUM(exact) AS exact, SUM(false_pass) AS false_pass,
 SUM(false_alarm) AS false_alarm, SUM(handoff) AS handoff, SUM(missed) AS missed
FROM checks GROUP BY run ORDER BY run;
SELECT batch, SUM(n) AS observations, SUM(exact) AS exact, SUM(false_pass) AS false_pass, SUM(missed) AS missed
FROM checks GROUP BY batch;