let clubsDbPromise = null;

export const loadClubsDb = () => {
  if (!clubsDbPromise) {
    clubsDbPromise = fetch("/clubs.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load clubs.json (${res.status})`);
        return res.json();
      })
      .then((data) => {
        const indexed = data.clubs.map((c) => ({
          id: c[0],
          name: c[1],
          nameLower: c[1].toLowerCase(),
          nationIdx: c[2],
          nation: c[2] >= 0 ? data.nations[c[2]] : "",
          rep: c[3],
          balance: c[4],
          statusIdx: c[5],
          status: c[5] >= 0 ? data.statuses[c[5]] : "",
          tf: c[6],
          yf: c[7]
        }));
        return {
          nations: data.nations,
          statuses: data.statuses,
          clubs: indexed
        };
      })
      .catch((err) => {
        clubsDbPromise = null;
        throw err;
      });
  }
  return clubsDbPromise;
};