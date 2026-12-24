# the Capulets' feast (Act I, Scene V) for Verona: a timed scene played to the production's own recording of I.5
# (Amenti-Readings romeo-and-juliet/ep05.json: the audio and the time of every cue), staged in the Capulets' orchard
import json, sys
E = json.load(open('/tmp/ep05.json')); C = E['cues']; M = dict((a, b) for a, b in C[0]['marks']); T = {q['n']: q for q in C}
def ln(n): q = T[n]; who = '' if q['role'] == 'Stage directions' else q['role']; return ['line', who, ' '.join(q['text'].replace('*', '').split())]
P = [['track', C[0]['audio']], ['set', 'feast']]
def at(n): P.append(['until', round(M[n], 2)])
P += [['at', 'capulet', 3, 2.6], ['face', 'capulet', [3, 12]], ['at', 'cousin', 1, 3.4], ['face', 'cousin', [2.5, 13]], ['at', 'juliet', 5.6, 9.4], ['face', 'juliet', [2.5, 13]],
      ['at', 'nurse', 7.6, 3.2], ['face', 'nurse', 'juliet'], ['at', 'tybalt', 10, 5.2], ['face', 'tybalt', [2.5, 13]], ['at', 'servant1', -6, 1.4], ['at', 'servant2', -4.4, 1.4],
      ['line', '', 'The Capulets\u2019 feast. Enter: skip ahead.']]
P += [['until', 150], ['at', 'romeo', 16.4, 8.0], ['at', 'benvolio', 16.8, 7.2], ['at', 'mercutio', 16.8, 8.8], ['go', 'romeo', -3.4, 18.4], ['go', 'benvolio', -4.8, 19.4], ['go', 'mercutio', -2.2, 19.8],
      ['line', '', 'Romeo, Benvolio and Mercutio come in by the garden gate, masked.']]
at(2); P += [ln(2)]
at(3); P += [ln(3), ['go', 'servant1', -1.2, 1.6]]
at(4); P += [ln(4)]
at(5); P += [ln(5), ['go', 'servant2', 7.8, 1.6]]
for n in (6, 7, 8): at(n); P += [ln(n)]
at(9); P += [['exit', 'servant2', 2.5, -1.4], ['go', 'servant1', -2.6, 16.6]]
at(10); P += [ln(10)]
at(11); P += [['go', 'capulet', 2.5, 8.1], ['face', 'capulet', 'romeo'], ['pose', 'capulet', 'arms'], ln(11)]
at(12); P += [['pose', 'capulet', 'stand'], ln(12)]
at(13); P += [['face', 'capulet', 'cousin'], ['go', 'cousin', 1.0, 7.6], ln(13)]
for n in (14, 15, 16, 17): at(n); P += [['face', 'cousin', 'capulet'], ln(n)]
at(18); P += [['face', 'romeo', 'juliet'], ['pose', 'romeo', 'point'], ln(18)]
at(19); P += [['face', 'servant1', 'romeo'], ln(19)]
at(20); P += [['pose', 'romeo', 'reach'], ln(20)]
at(21); P += [['face', 'tybalt', 'romeo'], ['pose', 'tybalt', 'point'], ['pose', 'romeo', 'stand'], ln(21)]
at(22); P += [['go', 'tybalt', 4.4, 7.0], ['face', 'capulet', 'tybalt'], ['pose', 'tybalt', 'stand'], ln(22)]
at(23); P += [['face', 'tybalt', 'capulet'], ['pose', 'tybalt', 'point'], ln(23)]
for n in range(24, 32):
    at(n); q = T[n]; P += [['pose', 'capulet', 'arms' if n in (28, 30) else 'stand'], ['pose', 'tybalt', 'point' if q['role'] == 'Tybalt' else 'stand'], ln(n)]
at(32); P += [['pose', 'tybalt', 'stand'], ['exit', 'tybalt', 2.5, -1.4], ['go', 'capulet', 2.0, 5.2], ['face', 'capulet', [3, 12]]]
at(34); P += [['go', 'romeo', 4.9, 10.2], ['face', 'juliet', 'romeo'], ln(34)]
at(35); P += [['face', 'romeo', 'juliet'], ['pose', 'romeo', 'reach'], ln(35)]
for n in (36, 37, 38, 39, 40): at(n); P += [ln(n)]
at(41); P += [['pose', 'romeo', 'lean'], ['line', '', 'He kisses her.']]
at(42); P += [ln(42)]
at(43); P += [['pose', 'romeo', 'stand'], ln(43)]
at(44); P += [ln(44)]
at(45); P += [['go', 'nurse', 6.4, 9.0], ln(45)]
for n in (46, 47): at(n); P += [ln(n)]
at(48); P += [['pose', 'romeo', 'sad'], ln(48)]
at(49); P += [['go', 'benvolio', 4.0, 11.2], ln(49)]
at(50); P += [ln(50)]
at(51); P += [['go', 'capulet', 2.5, 7.6], ['pose', 'capulet', 'arms'], ['face', 'capulet', [2.5, 20]], ln(51)]
at(52); P += [['dance', 'off'], ['pose', 'romeo', 'stand'], ['exit', 'romeo', 16.4, 8.0], ['exit', 'benvolio', 16.6, 7.4], ['exit', 'mercutio', 16.6, 8.6], ['exit', 'servant1', 2.5, -1.4],
              ['exit', 'capulet', 2.5, -1.4], ['exit', 'cousin', 2.2, -1.4], ['face', 'juliet', 'nurse'], ['face', 'nurse', 'juliet'], ln(53)]
for n in range(54, 64): at(n); P += [ln(n) if T[n]['role'] != 'Stage directions' else ['line', '', T[n]['text'].replace('*', '').strip('[] ')]]
at(64); P += [['line', '', 'One calls within: \u2018Juliet!\u2019']]
at(65); P += [ln(65)]
at(66); P += [['exit', 'juliet', 2.2, -1.4], ['exit', 'nurse', 2.8, -1.4], ['wait', 7], ['end']]
S = {"title": "Act I, Scene V \u00b7 The Capulets\u2019 feast, in the orchard by night.", "model": "verona-capulet-estate", "timed": True,
     "_about": "(22 Dec 2026) played to the Amenti Studios recording of I.5 (Amenti-Readings romeo-and-juliet/ep05.json): the party song, then the scene; each step waits for its cue's time in the recording. Laid out in the house's own frame: the house wall at z -2 with the balcony at x 2.5, the fountain at (2.5, 13), the orchard's garden gate in the east colonnade at (16.3, 8); the banquet under the colonnades; fireworks as it ends.",
     "cast": {"capulet": {"look": "capulet", "name": "Capulet"}, "cousin": {"look": "cousin", "name": "Capulet\u2019s Cousin"}, "juliet": {"look": "juliet", "name": "Juliet"}, "nurse": {"look": "nurse", "name": "Nurse"},
              "tybalt": {"look": "tybalt", "name": "Tybalt"}, "romeo": {"look": "romeo", "name": "Romeo", "mask": True}, "benvolio": {"look": "benvolio", "name": "Benvolio", "mask": True}, "mercutio": {"look": "mercutio", "name": "Mercutio", "mask": True},
              "servant1": {"look": "servant", "name": "Servant"}, "servant2": {"look": "citizen2", "name": "Second Servant"}}, "plan": P}
p = '/home/claude/mr/grounds/verona.json'; t = open(p).read(); v = json.loads(t)
v['scenes']['feast'] = S
ob = v['objectives']; ids = [o['id'] for o in ob]
F = {"id": "feast", "title": "I.5 \u00b7 The Capulets\u2019 feast: come by coach after dark", "mark": "THE CAPULETS\u2019 FEAST", "at": [106.5, -110.0], "r": 26, "after": "land", "up": 8, "night": True,
     "dayNote": "The Capulets\u2019 feast is tonight. Come back after dark: ] turns the clock on, Y calls a coach.",
     "note": "\u2018Go ask his name.\u2019 Old Capulet keeps an open house tonight: masks are welcome, and so, unknowingly, is a Montague."}
if 'feast' in ids: ob[ids.index('feast')] = F
else: ob.insert(ids.index('juliet'), F)
json.dump(v, open(p, 'w'), ensure_ascii=False, indent=1)
print(len(P), 'steps')
