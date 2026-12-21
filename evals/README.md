# Does the search find the right topic?

`npm run evals` scores the topic search on lines written in the style of job posts. No install needed.

| Search uses | Tuning set, first / top three | Hidden set, first / top three |
|---|---|---|
| Topic names only | 67% / 70% | 20% / 30% |
| Plus descriptions and links | 67% / 83% | 45% / 90% |
| Plus words job posts use | 97% / 100% | 90% / 100% |

30 lines were used for tuning and 20 were held back. **Read these with care:** the sets are small, and the same author wrote the lines and the word list, so the hidden score is probably flattering. The honest next step is to label lines from real job posts.
