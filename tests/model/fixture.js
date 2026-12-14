// Synthetic geometry for the file:// demo and tests only. Not a project plan.
window.sampleModel = (() => {
  function room(id, labelLt, polygon) {
    return { id, labelLt, areaM2: null, polygon };
  }

  function floor(level, rooms, partition, doors) {
    const walls = [];
    function wall(id, from, to, thicknessMm = 180) {
      walls.push({ id, from, to, thicknessMm });
    }
    wall('n', [0, 0], [9600, 0], 300);
    wall('e', [9600, 0], [9600, 7000], 300);
    wall('s', [9600, 7000], [0, 7000], 300);
    wall('w', [0, 7000], [0, 0], 300);
    wall('a', [5800, 0], [5800, 7000]);
    wall('b', [5800, 3800], [9600, 3800]);
    wall(...partition);
    if (level === 1) wall('d', [3600, 3800], [5800, 3800]);

    const openings = [];
    function opening(wallId, offsetMm, widthMm, kind = 'window') {
      openings.push({ wallId, offsetMm, widthMm, kind });
    }
    opening('n', 1100, 3100);
    opening('n', 7050, 1650);
    opening('e', 900, 1900);
    opening('s', 4600, 4000);
    opening('w', 4000, 1600);
    if (level === 1) opening('s', 1450, 1000, 'door');
    else opening('s', 850, 2100);
    for (const [id, offset] of doors) opening(id, offset, 950, 'door');
    return { level, rooms, walls, openings };
  }

  return {
    version: 1, unit: 'KR45-1', widthMm: 9600, depthMm: 7000,
    floors: [
      floor(1, [
        room('1-1', 'Svetainė', [[0,0],[5800,0],[5800,3800],[3600,3800],[3600,7000],[0,7000]]),
        room('1-2', 'Virtuvė', [[5800,0],[9600,0],[9600,3800],[5800,3800]]),
        room('1-3', 'Prieškambaris', [[5800,3800],[9600,3800],[9600,7000],[5800,7000]]),
        room('1-4', 'Drabužinė', [[3600,3800],[5800,3800],[5800,7000],[3600,7000]])
      ], ['c', [3600, 3800], [3600, 7000]], [['a', 2100], ['a', 5050], ['b', 900], ['d', 400]]),
      floor(2, [
        room('2-1', 'Miegamasis', [[0,0],[5800,0],[5800,3500],[0,3500]]),
        room('2-2', 'Darbo kambarys', [[0,3500],[5800,3500],[5800,7000],[0,7000]]),
        room('2-3', 'Vonios kambarys', [[5800,0],[9600,0],[9600,3800],[5800,3800]]),
        room('2-4', 'Koridorius', [[5800,3800],[9600,3800],[9600,7000],[5800,7000]])
      ], ['c', [0, 3500], [5800, 3500]], [['a', 4350], ['b', 1250], ['c', 4300]])
    ]
  };
})();
