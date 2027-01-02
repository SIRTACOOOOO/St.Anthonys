/* St. Anthony's Catholic Search — liturgical calendar engine
 * Two forms:  'of' = Ordinary Form (General Roman Calendar, USA)   'ef' = Traditional / 1962 (Rubrics of 1960)
 * Fixed-date data: General Roman Calendar of 1960 (classes I-IV) and the 1969/2002 General Roman Calendar (+ US adaptations).
 * All dates are handled in UTC so the result never depends on the visitor's time zone.
 * Check anything liturgically critical against your missal / ordo.  */
/*LITURGY_START*/
(function (root) {
  'use strict';
  var DAY = 864e5;
  var U = function (y, m, d) { return new Date(Date.UTC(y, m - 1, d)); };
  var add = function (d, n) { return new Date(d.getTime() + n * DAY); };
  var dow = function (d) { return d.getUTCDay(); };
  var P2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var ymd = function (d) { return d.getUTCFullYear() + '-' + P2(d.getUTCMonth() + 1) + '-' + P2(d.getUTCDate()); };
  var diff = function (a, b) { return Math.round((a - b) / DAY); };
  var prevSun = function (d) { return add(d, -dow(d)); };
  var nthSuffix = function (n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  var DOWN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var COL = { w: 'white', r: 'red', g: 'green', v: 'violet', p: 'rose', b: 'black' };

  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return U(y, mo, da);
  }
  var advent1 = function (y) { var x = U(y, 12, 25); return add(x, -((dow(x) || 7) + 21)); };

  /* ------------------------------------------------------------------ DATA */
  /* Traditional (1962): m-d|class|color|name   class 1,2,3  (0 = ferial day with only a commemoration)
     "(Com. of X)" at the end of a name = commemoration.  L after class (e.g. 2L) = feast of the Lord. */
  var EF_RAW = [
    '1-1|1|w|Octave Day of the Nativity of the Lord (Circumcision)',
    '1-5|0|w|Commemoration of St. Telesphorus, Pope and Martyr', '1-6|1|w|The Epiphany of the Lord',
    '1-11|0|w|Commemoration of St. Hyginus, Pope and Martyr', '1-13|2L|w|Commemoration of the Baptism of Our Lord Jesus Christ',
    '1-14|3|w|St. Hilary, Bishop, Confessor and Doctor (Com. of St. Felix)', '1-15|3|w|St. Paul the First Hermit (Com. of St. Maurus)',
    '1-16|3|r|St. Marcellus I, Pope and Martyr', '1-17|3|w|St. Anthony, Abbot', '1-18|0|r|Commemoration of St. Prisca, Virgin and Martyr',
    '1-19|0|r|Commemoration of Ss. Marius, Martha, Audifax and Abachum', '1-20|3|r|Ss. Fabian and Sebastian, Martyrs',
    '1-21|3|r|St. Agnes, Virgin and Martyr', '1-22|3|r|Ss. Vincent and Anastasius, Martyrs',
    '1-23|3|w|St. Raymond of Peñafort, Confessor (Com. of St. Emerentiana)', '1-24|3|r|St. Timothy, Bishop and Martyr',
    '1-25|3|w|The Conversion of St. Paul, Apostle (Com. of St. Peter)', '1-26|3|r|St. Polycarp, Bishop and Martyr',
    '1-27|3|w|St. John Chrysostom, Bishop, Confessor and Doctor', '1-28|3|w|St. Peter Nolasco, Confessor (Com. of St. Agnes)',
    '1-29|3|w|St. Francis de Sales, Bishop, Confessor and Doctor', '1-30|3|r|St. Martina, Virgin and Martyr', '1-31|3|w|St. John Bosco, Confessor',
    '2-1|3|r|St. Ignatius of Antioch, Bishop and Martyr', '2-2|2L|w|The Purification of the Blessed Virgin Mary (Candlemas)',
    '2-3|0|r|Commemoration of St. Blase, Bishop and Martyr', '2-4|3|w|St. Andrew Corsini, Bishop and Confessor', '2-5|3|r|St. Agatha, Virgin and Martyr',
    '2-6|3|w|St. Titus, Bishop and Confessor (Com. of St. Dorothy)', '2-7|3|w|St. Romuald, Abbot', '2-8|3|w|St. John of Matha, Confessor',
    '2-9|3|w|St. Cyril of Alexandria, Bishop, Confessor and Doctor (Com. of St. Apollonia)', '2-10|3|w|St. Scholastica, Virgin',
    '2-11|3|w|The Apparition of the Blessed Virgin Mary Immaculate (Our Lady of Lourdes)', '2-12|3|w|The Seven Holy Founders of the Servite Order',
    '2-14|0|r|Commemoration of St. Valentine, Priest and Martyr', '2-15|0|r|Commemoration of Ss. Faustinus and Jovita, Martyrs',
    '2-18|0|w|Commemoration of St. Simeon, Bishop and Martyr', '2-22|2|w|The Chair of St. Peter, Apostle (Com. of St. Paul)',
    '2-23|3|w|St. Peter Damian, Bishop, Confessor and Doctor', '2-24|2|r|St. Matthias, Apostle', '2-27|3|w|St. Gabriel of Our Lady of Sorrows, Confessor',
    '3-4|3|w|St. Casimir, Confessor (Com. of St. Lucius I)', '3-6|3|r|Ss. Perpetua and Felicity, Martyrs', '3-7|3|w|St. Thomas Aquinas, Confessor and Doctor',
    '3-8|3|w|St. John of God, Confessor', '3-9|3|w|St. Frances of Rome, Widow', '3-10|3|r|The Forty Holy Martyrs of Sebaste',
    '3-12|3|w|St. Gregory the Great, Pope, Confessor and Doctor', '3-17|3|w|St. Patrick, Bishop and Confessor',
    '3-18|3|w|St. Cyril of Jerusalem, Bishop, Confessor and Doctor', '3-19|1|w|St. Joseph, Spouse of the Blessed Virgin Mary, Confessor, Patron of the Universal Church',
    '3-21|3|w|St. Benedict, Abbot', '3-24|3|w|St. Gabriel the Archangel', '3-25|1L|w|The Annunciation of the Blessed Virgin Mary',
    '3-27|3|w|St. John Damascene, Confessor and Doctor', '3-28|3|w|St. John Capistran, Confessor',
    '4-2|3|w|St. Francis of Paola, Confessor', '4-4|3|w|St. Isidore, Bishop, Confessor and Doctor', '4-5|3|w|St. Vincent Ferrer, Confessor',
    '4-11|3|w|St. Leo the Great, Pope, Confessor and Doctor', '4-13|3|r|St. Hermenegild, Martyr', '4-14|3|r|St. Justin Martyr (Com. of Ss. Tiburtius, Valerian and Maximus)',
    '4-17|0|r|Commemoration of St. Anicetus, Pope and Martyr', '4-21|3|w|St. Anselm, Bishop, Confessor and Doctor', '4-22|3|r|Ss. Soter and Caius, Popes and Martyrs',
    '4-23|0|r|Commemoration of St. George, Martyr', '4-24|3|r|St. Fidelis of Sigmaringen, Martyr', '4-25|2|r|St. Mark, Evangelist (Greater Litany)',
    '4-26|3|r|Ss. Cletus and Marcellinus, Popes and Martyrs', '4-27|3|w|St. Peter Canisius, Confessor and Doctor', '4-28|3|w|St. Paul of the Cross, Confessor',
    '4-29|3|r|St. Peter of Verona, Martyr', '4-30|3|w|St. Catherine of Siena, Virgin',
    '5-1|1|w|St. Joseph the Workman', '5-2|3|w|St. Athanasius, Bishop, Confessor and Doctor', '5-3|0|r|Commemoration of Ss. Alexander, Eventius, Theodulus and Juvenal',
    '5-4|3|w|St. Monica, Widow', '5-5|3|w|St. Pius V, Pope and Confessor', '5-7|3|r|St. Stanislaus, Bishop and Martyr', '5-9|3|w|St. Gregory Nazianzen, Bishop, Confessor and Doctor',
    '5-10|3|w|St. Antoninus, Bishop and Confessor', '5-11|2|r|Ss. Philip and James, Apostles', '5-12|3|r|Ss. Nereus, Achilleus, Domitilla and Pancras, Martyrs',
    '5-13|3|w|St. Robert Bellarmine, Bishop, Confessor and Doctor', '5-14|0|r|Commemoration of St. Boniface, Martyr', '5-15|3|w|St. John Baptist de la Salle, Confessor',
    '5-16|3|w|St. Ubald, Bishop and Confessor', '5-17|3|w|St. Paschal Baylon, Confessor', '5-18|3|r|St. Venantius, Martyr', '5-19|3|w|St. Peter Celestine, Pope and Confessor',
    '5-20|3|w|St. Bernardine of Siena, Confessor', '5-25|3|w|St. Gregory VII, Pope and Confessor', '5-26|3|w|St. Philip Neri, Confessor',
    '5-27|3|w|St. Bede the Venerable, Confessor and Doctor', '5-28|3|w|St. Augustine of Canterbury, Bishop and Confessor', '5-29|3|w|St. Mary Magdalen de Pazzi, Virgin',
    '5-30|0|r|Commemoration of St. Felix I, Pope and Martyr', '5-31|2L|w|The Queenship of the Blessed Virgin Mary',
    '6-1|3|w|St. Angela Merici, Virgin', '6-2|0|r|Commemoration of Ss. Marcellinus, Peter and Erasmus', '6-4|3|w|St. Francis Caracciolo, Confessor',
    '6-5|3|r|St. Boniface, Bishop and Martyr', '6-6|3|w|St. Norbert, Bishop and Confessor', '6-9|0|r|Commemoration of Ss. Primus and Felician',
    '6-10|3|w|St. Margaret of Scotland, Widow', '6-11|3|r|St. Barnabas, Apostle', '6-12|3|w|St. John of San Facundo, Confessor',
    '6-13|3|w|St. Anthony of Padua, Confessor and Doctor', '6-14|3|w|St. Basil the Great, Bishop, Confessor and Doctor', '6-15|0|r|Commemoration of Ss. Vitus, Modestus and Crescentia',
    '6-17|3|w|St. Gregory Barbarigo, Bishop and Confessor', '6-18|3|w|St. Ephraem the Syrian, Deacon, Confessor and Doctor', '6-19|3|w|St. Juliana Falconieri, Virgin',
    '6-20|0|r|Commemoration of St. Silverius, Pope and Martyr', '6-21|3|w|St. Aloysius Gonzaga, Confessor', '6-22|3|w|St. Paulinus of Nola, Bishop and Confessor',
    '6-23|2|v|Vigil of the Nativity of St. John the Baptist', '6-24|1|w|The Nativity of St. John the Baptist', '6-25|3|w|St. William, Abbot',
    '6-26|3|r|Ss. John and Paul, Martyrs', '6-28|2|v|Vigil of Ss. Peter and Paul', '6-29|1|r|Ss. Peter and Paul, Apostles', '6-30|0|r|Commemoration of St. Paul, Apostle',
    '7-1|1L|r|The Most Precious Blood of Our Lord Jesus Christ', '7-2|2L|w|The Visitation of the Blessed Virgin Mary', '7-3|3|r|St. Irenaeus, Bishop and Martyr',
    '7-5|3|w|St. Anthony Mary Zaccaria, Confessor', '7-7|3|w|Ss. Cyril and Methodius, Bishops and Confessors', '7-8|3|w|St. Elizabeth of Portugal, Widow',
    '7-10|3|r|The Seven Holy Brothers, Martyrs, and Ss. Rufina and Secunda, Virgins and Martyrs', '7-11|0|r|Commemoration of St. Pius I, Pope and Martyr',
    '7-12|3|w|St. John Gualbert, Abbot', '7-14|3|w|St. Bonaventure, Bishop, Confessor and Doctor', '7-15|3|w|St. Henry II, Emperor and Confessor',
    '7-16|0|w|Commemoration of Our Lady of Mount Carmel', '7-17|0|w|Commemoration of St. Alexius, Confessor', '7-18|3|w|St. Camillus de Lellis, Confessor',
    '7-19|3|w|St. Vincent de Paul, Confessor', '7-20|3|w|St. Jerome Emiliani, Confessor', '7-21|3|w|St. Lawrence of Brindisi, Confessor and Doctor',
    '7-22|3|w|St. Mary Magdalene, Penitent', '7-23|3|r|St. Apollinaris, Bishop and Martyr', '7-24|0|r|Commemoration of St. Christina, Virgin and Martyr',
    '7-25|2|r|St. James the Greater, Apostle (Com. of St. Christopher)', '7-26|2|w|St. Anne, Mother of the Blessed Virgin Mary', '7-27|0|r|Commemoration of St. Pantaleon, Martyr',
    '7-28|3|r|Ss. Nazarius, Celsus, Victor I and Innocent I', '7-29|3|w|St. Martha, Virgin', '7-30|0|r|Commemoration of Ss. Abdon and Sennen, Martyrs', '7-31|3|w|St. Ignatius of Loyola, Confessor',
    '8-1|0|r|Commemoration of the Holy Machabees, Martyrs', '8-2|3|w|St. Alphonsus Liguori, Bishop, Confessor and Doctor', '8-4|3|w|St. Dominic, Confessor',
    '8-5|3|w|The Dedication of the Basilica of Our Lady of the Snows', '8-6|2L|w|The Transfiguration of Our Lord Jesus Christ', '8-7|3|w|St. Cajetan, Confessor',
    '8-8|3|w|St. John Mary Vianney, Confessor', '8-9|3|v|Vigil of St. Lawrence (Com. of St. Romanus)', '8-10|2|r|St. Lawrence, Martyr', '8-11|0|r|Commemoration of Ss. Tiburtius and Susanna',
    '8-12|3|w|St. Clare, Virgin', '8-13|0|r|Commemoration of Ss. Hippolytus and Cassian, Martyrs', '8-14|2|v|Vigil of the Assumption (Com. of St. Eusebius)',
    '8-15|1|w|The Assumption of the Blessed Virgin Mary', '8-16|2|w|St. Joachim, Father of the Blessed Virgin Mary', '8-17|3|w|St. Hyacinth, Confessor', '8-18|0|r|Commemoration of St. Agapitus, Martyr',
    '8-19|3|w|St. John Eudes, Confessor', '8-20|3|w|St. Bernard, Abbot and Doctor', '8-21|3|w|St. Jane Frances de Chantal, Widow', '8-22|2|w|The Immaculate Heart of Mary',
    '8-23|3|w|St. Philip Benizi, Confessor', '8-24|2|r|St. Bartholomew, Apostle', '8-25|3|w|St. Louis IX, King and Confessor', '8-26|0|r|Commemoration of St. Zephyrinus, Pope and Martyr',
    '8-27|3|w|St. Joseph Calasanctius, Confessor', '8-28|3|w|St. Augustine, Bishop, Confessor and Doctor', '8-29|3|r|The Beheading of St. John the Baptist',
    '8-30|3|w|St. Rose of Lima, Virgin', '8-31|3|w|St. Raymond Nonnatus, Confessor',
    '9-1|0|w|Commemoration of St. Giles, Abbot (Com. of the Twelve Holy Brothers)', '9-2|3|w|St. Stephen of Hungary, King and Confessor', '9-3|3|w|St. Pius X, Pope and Confessor',
    '9-5|3|w|St. Laurence Justinian, Bishop and Confessor', '9-8|2L|w|The Nativity of the Blessed Virgin Mary (Com. of St. Hadrian)', '9-9|0|r|Commemoration of St. Gorgonius, Martyr',
    '9-10|3|w|St. Nicholas of Tolentino, Confessor', '9-11|0|r|Commemoration of Ss. Protus and Hyacinth', '9-12|3|w|The Most Holy Name of Mary',
    '9-14|2L|r|The Exaltation of the Holy Cross', '9-15|2|w|The Seven Sorrows of the Blessed Virgin Mary (Com. of St. Nicomedes)', '9-16|3|r|Ss. Cornelius and Cyprian, Martyrs (Com. of Ss. Euphemia, Lucy and Geminianus)',
    '9-17|0|w|Commemoration of the Impression of the Stigmata of St. Francis', '9-18|3|w|St. Joseph of Cupertino, Confessor', '9-19|3|r|St. Januarius and Companions, Martyrs',
    '9-20|0|r|Commemoration of Ss. Eustace and Companions, Martyrs', '9-21|2|r|St. Matthew, Apostle and Evangelist', '9-22|3|w|St. Thomas of Villanova, Bishop and Confessor (Com. of Ss. Maurice and Companions)',
    '9-23|3|r|St. Linus, Pope and Martyr (Com. of St. Thecla)', '9-24|0|w|Commemoration of Our Lady of Ransom', '9-26|0|r|Commemoration of Ss. Cyprian and Justina',
    '9-27|3|r|Ss. Cosmas and Damian, Martyrs', '9-28|3|r|St. Wenceslaus, Duke and Martyr', '9-29|1|w|The Dedication of St. Michael the Archangel', '9-30|3|w|St. Jerome, Priest, Confessor and Doctor',
    '10-1|0|w|Commemoration of St. Remigius, Bishop and Confessor', '10-2|3|w|The Holy Guardian Angels', '10-3|3|w|St. Teresa of the Child Jesus, Virgin', '10-4|3|w|St. Francis of Assisi, Confessor',
    '10-5|0|r|Commemoration of St. Placid and Companions, Martyrs', '10-6|3|w|St. Bruno, Confessor', '10-7|2|w|The Most Holy Rosary of the Blessed Virgin Mary (Com. of St. Mark, Pope)',
    '10-8|3|w|St. Bridget, Widow (Com. of Ss. Sergius, Bacchus, Marcellus and Apuleius)', '10-9|3|w|St. John Leonardi, Confessor (Com. of Ss. Denis, Rusticus and Eleutherius)',
    '10-10|3|w|St. Francis Borgia, Confessor', '10-11|2|w|The Maternity of the Blessed Virgin Mary', '10-13|3|w|St. Edward, King and Confessor', '10-14|3|r|St. Callistus I, Pope and Martyr',
    '10-15|3|w|St. Teresa of Ávila, Virgin', '10-16|3|w|St. Hedwig, Widow', '10-17|3|w|St. Margaret Mary Alacoque, Virgin', '10-18|2|r|St. Luke, Evangelist',
    '10-19|3|w|St. Peter of Alcantara, Confessor', '10-20|3|w|St. John Cantius, Confessor', '10-21|0|r|Commemoration of St. Hilarion (Com. of Ss. Ursula and Companions)',
    '10-23|3|w|St. Anthony Mary Claret, Bishop and Confessor', '10-24|3|w|St. Raphael the Archangel', '10-25|0|r|Commemoration of Ss. Chrysanthus and Daria', '10-26|0|r|Commemoration of St. Evaristus, Pope and Martyr',
    '10-28|2|r|Ss. Simon and Jude, Apostles',
    '11-1|1|w|All Saints', '11-2|1|b|The Commemoration of All the Faithful Departed (All Souls)', '11-4|3|w|St. Charles Borromeo, Bishop and Confessor (Com. of Ss. Vitalis and Agricola)',
    '11-8|0|r|Commemoration of the Four Crowned Martyrs', '11-9|2L|w|The Dedication of the Archbasilica of the Most Holy Saviour (Com. of St. Theodore)',
    '11-10|3|w|St. Andrew Avellino, Confessor (Com. of Ss. Tryphon, Respicius and Nympha)', '11-11|3|w|St. Martin of Tours, Bishop and Confessor (Com. of St. Mennas)',
    '11-12|3|r|St. Martin I, Pope and Martyr', '11-13|3|w|St. Didacus, Confessor', '11-14|3|r|St. Josaphat, Bishop and Martyr', '11-15|3|w|St. Albert the Great, Bishop, Confessor and Doctor',
    '11-16|3|w|St. Gertrude, Virgin', '11-17|3|w|St. Gregory Thaumaturgus, Bishop and Confessor', '11-18|3|w|The Dedication of the Basilicas of Ss. Peter and Paul',
    '11-19|3|w|St. Elizabeth of Hungary, Widow (Com. of St. Pontian)', '11-20|3|w|St. Felix of Valois, Confessor', '11-21|3|w|The Presentation of the Blessed Virgin Mary',
    '11-22|3|r|St. Cecilia, Virgin and Martyr', '11-23|3|r|St. Clement I, Pope and Martyr (Com. of St. Felicitas)', '11-24|3|w|St. John of the Cross, Confessor and Doctor (Com. of St. Chrysogonus)',
    '11-25|3|r|St. Catherine of Alexandria, Virgin and Martyr', '11-26|3|w|St. Sylvester Gozzolini, Abbot (Com. of St. Peter of Alexandria)', '11-29|0|r|Commemoration of St. Saturninus, Martyr',
    '11-30|2|r|St. Andrew, Apostle',
    '12-2|3|r|St. Bibiana, Virgin and Martyr', '12-3|3|w|St. Francis Xavier, Confessor', '12-4|3|w|St. Peter Chrysologus, Bishop, Confessor and Doctor (Com. of St. Barbara)',
    '12-5|0|w|Commemoration of St. Sabbas, Abbot', '12-6|3|w|St. Nicholas, Bishop and Confessor', '12-7|3|w|St. Ambrose, Bishop, Confessor and Doctor',
    '12-8|1|w|The Immaculate Conception of the Blessed Virgin Mary', '12-10|0|r|Commemoration of St. Melchiades, Pope and Martyr', '12-11|3|r|St. Damasus I, Pope and Confessor',
    '12-13|3|r|St. Lucy, Virgin and Martyr', '12-16|3|r|St. Eusebius of Vercelli, Bishop and Martyr', '12-21|2|r|St. Thomas, Apostle', '12-24|1|v|Vigil of the Nativity of Our Lord',
    '12-25|1|w|The Nativity of Our Lord Jesus Christ (Christmas)', '12-26|2|r|St. Stephen, Protomartyr', '12-27|2|w|St. John, Apostle and Evangelist', '12-28|2|r|The Holy Innocents, Martyrs',
    '12-29|2|w|Fifth Day within the Octave of the Nativity (Com. of St. Thomas Becket)', '12-30|2|w|Sixth Day within the Octave of the Nativity', '12-31|2|w|Seventh Day within the Octave of the Nativity (Com. of St. Sylvester I)'
  ];

  /* Ordinary Form: m-d|rank|color|name   S solemnity, L feast of the Lord, F feast, M memorial, O optional memorial */
  var OF_RAW = [
    '1-1|S|w|Mary, the Holy Mother of God', '1-2|M|w|Ss. Basil the Great and Gregory Nazianzen, Bishops and Doctors', '1-3|O|w|The Most Holy Name of Jesus', '1-4|M|w|St. Elizabeth Ann Seton, Religious', '1-5|M|w|St. John Neumann, Bishop', '1-6|O|w|St. André Bessette, Religious', '1-7|O|w|St. Raymond of Peñafort, Priest',
    '1-13|O|w|St. Hilary, Bishop and Doctor', '1-17|M|w|St. Anthony, Abbot', '1-20|O|r|St. Fabian, Pope and Martyr', '1-20|O|r|St. Sebastian, Martyr', '1-21|M|r|St. Agnes, Virgin and Martyr',
    '1-24|M|w|St. Francis de Sales, Bishop and Doctor', '1-25|F|w|The Conversion of St. Paul the Apostle', '1-26|M|w|Ss. Timothy and Titus, Bishops', '1-27|O|w|St. Angela Merici, Virgin',
    '1-28|M|w|St. Thomas Aquinas, Priest and Doctor', '1-31|M|w|St. John Bosco, Priest',
    '2-2|L|w|The Presentation of the Lord', '2-3|O|r|St. Blaise, Bishop and Martyr', '2-3|O|w|St. Ansgar, Bishop', '2-5|M|r|St. Agatha, Virgin and Martyr', '2-6|M|r|St. Paul Miki and Companions, Martyrs',
    '2-8|O|w|St. Jerome Emiliani', '2-8|O|w|St. Josephine Bakhita, Virgin', '2-10|M|w|St. Scholastica, Virgin', '2-11|O|w|Our Lady of Lourdes', '2-14|M|w|Ss. Cyril, Monk, and Methodius, Bishop',
    '2-17|O|w|The Seven Holy Founders of the Servite Order', '2-21|O|w|St. Peter Damian, Bishop and Doctor', '2-22|F|w|The Chair of St. Peter the Apostle', '2-23|M|r|St. Polycarp, Bishop and Martyr',
    '3-3|O|w|St. Katharine Drexel, Virgin', '3-4|O|w|St. Casimir', '3-7|M|r|Ss. Perpetua and Felicity, Martyrs', '3-8|O|w|St. John of God, Religious', '3-9|O|w|St. Frances of Rome, Religious', '3-17|O|w|St. Patrick, Bishop',
    '3-18|O|w|St. Cyril of Jerusalem, Bishop and Doctor', '3-19|S|w|St. Joseph, Spouse of the Blessed Virgin Mary', '3-23|O|w|St. Turibius of Mogrovejo, Bishop', '3-25|S|w|The Annunciation of the Lord',
    '4-2|O|w|St. Francis of Paola, Hermit', '4-4|O|w|St. Isidore, Bishop and Doctor', '4-5|O|w|St. Vincent Ferrer, Priest', '4-7|M|w|St. John Baptist de la Salle, Priest', '4-11|M|r|St. Stanislaus, Bishop and Martyr',
    '4-13|O|r|St. Martin I, Pope and Martyr', '4-21|O|w|St. Anselm, Bishop and Doctor', '4-23|O|r|St. George, Martyr', '4-23|O|r|St. Adalbert, Bishop and Martyr', '4-24|O|r|St. Fidelis of Sigmaringen, Priest and Martyr',
    '4-25|F|r|St. Mark the Evangelist', '4-28|O|r|St. Peter Chanel, Priest and Martyr', '4-28|O|w|St. Louis Grignion de Montfort, Priest', '4-29|M|w|St. Catherine of Siena, Virgin and Doctor', '4-30|O|w|St. Pius V, Pope',
    '5-1|O|w|St. Joseph the Worker', '5-2|M|w|St. Athanasius, Bishop and Doctor', '5-3|F|r|Ss. Philip and James, Apostles', '5-10|O|w|St. Damien de Veuster, Priest', '5-12|O|r|Ss. Nereus and Achilleus, Martyrs',
    '5-12|O|r|St. Pancras, Martyr', '5-13|O|w|Our Lady of Fatima', '5-14|F|r|St. Matthias the Apostle', '5-15|O|w|St. Isidore the Farmer', '5-18|O|r|St. John I, Pope and Martyr', '5-20|O|w|St. Bernardine of Siena, Priest',
    '5-21|O|r|St. Christopher Magallanes, Priest, and Companions, Martyrs', '5-22|O|w|St. Rita of Cascia, Religious', '5-25|O|w|St. Bede the Venerable, Priest and Doctor', '5-25|O|w|St. Gregory VII, Pope',
    '5-25|O|w|St. Mary Magdalene de Pazzi, Virgin', '5-26|M|w|St. Philip Neri, Priest', '5-27|O|w|St. Augustine of Canterbury, Bishop', '5-31|F|w|The Visitation of the Blessed Virgin Mary',
    '6-1|M|r|St. Justin, Martyr', '6-2|O|r|Ss. Marcellinus and Peter, Martyrs', '6-3|M|r|Ss. Charles Lwanga and Companions, Martyrs', '6-5|M|r|St. Boniface, Bishop and Martyr', '6-6|O|w|St. Norbert, Bishop',
    '6-9|O|w|St. Ephrem, Deacon and Doctor', '6-11|M|r|St. Barnabas, Apostle', '6-13|M|w|St. Anthony of Padua, Priest and Doctor', '6-19|O|w|St. Romuald, Abbot', '6-21|M|w|St. Aloysius Gonzaga, Religious',
    '6-22|O|w|St. Paulinus of Nola, Bishop', '6-22|M|r|Ss. John Fisher, Bishop, and Thomas More, Martyrs', '6-24|S|w|The Nativity of St. John the Baptist', '6-27|O|w|St. Cyril of Alexandria, Bishop and Doctor',
    '6-28|M|r|St. Irenaeus, Bishop and Martyr', '6-29|S|r|Ss. Peter and Paul, Apostles',
    '7-1|O|w|St. Junípero Serra, Priest', '7-3|F|r|St. Thomas the Apostle', '7-5|O|w|St. Anthony Zaccaria, Priest', '7-6|O|r|St. Maria Goretti, Virgin and Martyr', '7-9|O|r|St. Augustine Zhao Rong, Priest, and Companions, Martyrs', '7-11|M|w|St. Benedict, Abbot',
    '7-13|O|w|St. Henry', '7-14|M|w|St. Kateri Tekakwitha, Virgin', '7-15|M|w|St. Bonaventure, Bishop and Doctor', '7-16|O|w|Our Lady of Mount Carmel', '7-18|O|w|St. Camillus de Lellis, Priest',
    '7-20|O|r|St. Apollinaris, Bishop and Martyr', '7-21|O|w|St. Lawrence of Brindisi, Priest and Doctor', '7-22|F|w|St. Mary Magdalene', '7-23|O|w|St. Bridget, Religious', '7-24|O|w|St. Sharbel Makhlūf, Priest',
    '7-25|F|r|St. James the Apostle', '7-26|M|w|Ss. Joachim and Anne, Parents of the Blessed Virgin Mary', '7-29|M|w|St. Martha', '7-30|O|w|St. Peter Chrysologus, Bishop and Doctor', '7-31|M|w|St. Ignatius of Loyola, Priest',
    '8-1|M|w|St. Alphonsus Liguori, Bishop and Doctor', '8-2|O|w|St. Eusebius of Vercelli, Bishop', '8-2|O|w|St. Peter Julian Eymard, Priest', '8-4|M|w|St. John Mary Vianney, Priest', '8-5|O|w|The Dedication of the Basilica of St. Mary Major',
    '8-6|L|w|The Transfiguration of the Lord', '8-7|O|r|St. Sixtus II, Pope, and Companions, Martyrs', '8-7|O|w|St. Cajetan, Priest', '8-8|M|w|St. Dominic, Priest', '8-9|O|r|St. Teresa Benedicta of the Cross (Edith Stein), Virgin and Martyr',
    '8-10|F|r|St. Lawrence, Deacon and Martyr', '8-11|M|w|St. Clare, Virgin', '8-12|O|w|St. Jane Frances de Chantal, Religious', '8-13|O|r|Ss. Pontian, Pope, and Hippolytus, Priest, Martyrs', '8-14|M|r|St. Maximilian Mary Kolbe, Priest and Martyr',
    '8-15|S|w|The Assumption of the Blessed Virgin Mary', '8-16|O|w|St. Stephen of Hungary', '8-19|O|w|St. John Eudes, Priest', '8-20|M|w|St. Bernard of Clairvaux, Abbot and Doctor', '8-21|M|w|St. Pius X, Pope',
    '8-22|M|w|The Queenship of the Blessed Virgin Mary', '8-23|O|w|St. Rose of Lima, Virgin', '8-24|F|r|St. Bartholomew the Apostle', '8-25|O|w|St. Louis of France', '8-25|O|w|St. Joseph Calasanz, Priest',
    '8-27|M|w|St. Monica', '8-28|M|w|St. Augustine of Hippo, Bishop and Doctor', '8-29|M|r|The Passion of St. John the Baptist',
    '9-3|M|w|St. Gregory the Great, Pope and Doctor', '9-5|O|w|St. Teresa of Calcutta, Religious', '9-8|F|w|The Nativity of the Blessed Virgin Mary', '9-9|M|w|St. Peter Claver, Priest', '9-12|O|w|The Most Holy Name of Mary', '9-13|M|w|St. John Chrysostom, Bishop and Doctor',
    '9-14|L|r|The Exaltation of the Holy Cross', '9-15|M|w|Our Lady of Sorrows', '9-16|M|r|Ss. Cornelius, Pope, and Cyprian, Bishop, Martyrs', '9-17|O|w|St. Robert Bellarmine, Bishop and Doctor', '9-19|O|r|St. Januarius, Bishop and Martyr',
    '9-20|M|r|Ss. Andrew Kim Tae-gŏn, Priest, Paul Chŏng Ha-sang and Companions, Martyrs', '9-21|F|r|St. Matthew, Apostle and Evangelist', '9-23|M|w|St. Pius of Pietrelcina (Padre Pio), Priest', '9-26|O|r|Ss. Cosmas and Damian, Martyrs',
    '9-27|M|w|St. Vincent de Paul, Priest', '9-28|O|r|St. Wenceslaus, Martyr', '9-28|O|r|St. Lawrence Ruiz and Companions, Martyrs', '9-29|F|w|Ss. Michael, Gabriel and Raphael, Archangels', '9-30|M|w|St. Jerome, Priest and Doctor',
    '10-1|M|w|St. Thérèse of the Child Jesus, Virgin and Doctor', '10-2|M|w|The Holy Guardian Angels', '10-4|M|w|St. Francis of Assisi', '10-5|O|w|St. Faustina Kowalska, Virgin', '10-6|O|w|St. Bruno, Priest', '10-7|M|w|Our Lady of the Rosary',
    '10-9|O|r|St. Denis, Bishop, and Companions, Martyrs', '10-9|O|w|St. John Leonardi, Priest', '10-14|O|r|St. Callistus I, Pope and Martyr', '10-15|M|w|St. Teresa of Jesus (Teresa of Ávila), Virgin and Doctor', '10-16|O|w|St. Hedwig, Religious',
    '10-16|O|w|St. Margaret Mary Alacoque, Virgin', '10-17|M|r|St. Ignatius of Antioch, Bishop and Martyr', '10-18|F|r|St. Luke the Evangelist', '10-19|M|r|Ss. Isaac Jogues, John de Brébeuf, Priests, and Companions, Martyrs',
    '10-22|O|w|St. John Paul II, Pope', '10-23|O|w|St. John of Capistrano, Priest', '10-24|O|w|St. Anthony Mary Claret, Bishop', '10-28|F|r|Ss. Simon and Jude, Apostles',
    '11-1|S|w|All Saints', '11-2|S|v|The Commemoration of All the Faithful Departed (All Souls)', '11-3|O|w|St. Martin de Porres, Religious', '11-4|M|w|St. Charles Borromeo, Bishop', '11-9|L|w|The Dedication of the Lateran Basilica',
    '11-10|M|w|St. Leo the Great, Pope and Doctor', '11-11|M|w|St. Martin of Tours, Bishop', '11-12|M|r|St. Josaphat, Bishop and Martyr', '11-13|M|w|St. Frances Xavier Cabrini, Virgin', '11-15|O|w|St. Albert the Great, Bishop and Doctor',
    '11-16|O|w|St. Margaret of Scotland', '11-16|O|w|St. Gertrude the Great, Virgin', '11-17|M|w|St. Elizabeth of Hungary, Religious', '11-18|O|w|The Dedication of the Basilicas of Ss. Peter and Paul, Apostles', '11-21|M|w|The Presentation of the Blessed Virgin Mary',
    '11-22|M|r|St. Cecilia, Virgin and Martyr', '11-23|O|r|St. Clement I, Pope and Martyr', '11-23|O|r|St. Columban, Abbot', '11-24|M|r|St. Andrew Dũng-Lạc, Priest, and Companions, Martyrs', '11-25|O|r|St. Catherine of Alexandria, Virgin and Martyr',
    '11-30|F|r|St. Andrew the Apostle',
    '12-3|M|w|St. Francis Xavier, Priest', '12-4|O|w|St. John Damascene, Priest and Doctor', '12-6|O|w|St. Nicholas, Bishop', '12-7|M|w|St. Ambrose, Bishop and Doctor', '12-8|S|w|The Immaculate Conception of the Blessed Virgin Mary',
    '12-9|O|w|St. Juan Diego Cuauhtlatoatzin', '12-11|O|w|St. Damasus I, Pope', '12-12|F|w|Our Lady of Guadalupe', '12-13|M|r|St. Lucy, Virgin and Martyr', '12-14|M|w|St. John of the Cross, Priest and Doctor',
    '12-21|O|w|St. Peter Canisius, Priest and Doctor', '12-23|O|w|St. John of Kanty, Priest', '12-25|S|w|The Nativity of the Lord (Christmas)', '12-26|F|r|St. Stephen, the First Martyr', '12-27|F|w|St. John, Apostle and Evangelist',
    '12-28|F|r|The Holy Innocents, Martyrs', '12-29|O|r|St. Thomas Becket, Bishop and Martyr', '12-31|O|w|St. Sylvester I, Pope'
  ];

  function parse(arr, form) {
    var map = {}, list = [];
    arr.forEach(function (ln) {
      var p = ln.split('|'), md = p[0].split('-'), m = +md[0], d = +md[1], key = m * 100 + d, e;
      var nm = p.slice(3).join('|'), com = '';
      var mm = nm.match(/\s*\((Com\. of [^)]+)\)\s*$/);
      if (mm) { com = mm[1].replace('Com. of ', ''); nm = nm.replace(mm[0], ''); }
      if (form === 'ef') {
        var cl = p[1]; var lord = /L$/.test(cl); cl = +cl.replace('L', '');
        e = { m: m, d: d, cls: cl, lord: lord, color: COL[p[2]], name: nm, com: com };
        e.prio = cl === 1 ? 4 : cl === 2 ? (lord ? 5.5 : 7) : cl === 3 ? 8 : 11;
        if (/^Vigil/.test(nm)) e.prio = 4.5, e.vigil = true;
        if (key === 1208) e.prio = 2.5;
        if (key === 1224) e.vigil = true;
        e.label = cl === 0 ? 'Commemoration' : ['', 'I Class', 'II Class', 'III Class'][cl];
      } else {
        var r = p[1];
        e = { m: m, d: d, rk: r, color: COL[p[2]], name: nm, com: com };
        e.prio = { S: 3, L: 5, F: 7, M: 10, O: 12 }[r];
        e.label = { S: 'Solemnity', L: 'Feast of the Lord', F: 'Feast', M: 'Memorial', O: 'Optional Memorial' }[r];
      }
      (map[key] = map[key] || []).push(e); list.push(e);
    });
    return { map: map, list: list };
  }
  var DATA = { ef: parse(EF_RAW, 'ef'), of: parse(OF_RAW, 'of') };

  /* ------------------------------------------------------------ TEMPORAL — TRADITIONAL (1962) */
  function efTemporal(d) {
    var y = d.getUTCFullYear(), E = easter(y), sept = add(E, -63), ash = add(E, -46), adv = advent1(y), pent = add(E, 49);
    var t = diff(d, E), wd = dow(d), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), R;
    var feria = function (name, color, prio, season, cls) { return { name: name, color: color, prio: prio === undefined ? 12 : prio, season: season, cls: cls || 'IV Class' }; };
    var dName = DOWN[wd];
    var ordinal = function (n) { return nthSuffix(n); };
    // ---- Advent
    if (d >= adv && md <= 1224) {
      var k = diff(d, adv), wk = Math.floor(k / 7) + 1;
      if (wd === 0) return { name: ordinal(wk) + ' Sunday of Advent', color: wk === 3 ? 'rose' : 'violet', prio: 3, season: 'Advent', cls: 'I Class', sunday: true };
      var a3 = add(adv, 14), emb = [3, 5, 6].some(function (x) { return diff(d, a3) === x; });
      if (emb) return { name: 'Ember ' + dName + ' of Advent', color: 'violet', prio: 7.2, season: 'Advent', cls: 'II Class', ember: true };
      if (md >= 1217) return { name: 'Advent Feria — ' + dName + ', December ' + d.getUTCDate(), color: 'violet', prio: 7.5, season: 'Advent', cls: 'II Class' };
      return { name: dName + ' of the ' + ordinal(wk) + ' Week of Advent', color: 'violet', prio: 8.5, season: 'Advent', cls: 'III Class' };
    }
    // ---- Christmastide through Dec 31 / Jan 5
    if (md >= 1225 || md <= 105) {
      if (wd === 0 && md !== 1225 && md !== 101) return { name: 'Sunday within the Octave of the Nativity', color: 'white', prio: 6, season: 'Christmas', cls: 'II Class', sunday: true };
      if (wd === 0 && md >= 102 && md <= 105) return { name: 'Holy Name of Jesus', color: 'white', prio: 6, season: 'Christmas', cls: 'II Class', sunday: true };
      if (md === 102) return { name: 'Holy Name of Jesus', color: 'white', prio: 6, season: 'Christmas', cls: 'II Class' }; // when no Sunday Jan 2-5 -> handled below
      return feria('Feria of Christmastide — ' + dName, 'white', 12, 'Christmas');
    }
    // ---- after Epiphany up to Septuagesima
    if (d < sept) {
      if (md === 106) return feria('Epiphany', 'white', 1, 'Epiphany', 'I Class');
      var hf = U(y, 1, 7); hf = add(hf, (7 - dow(hf)) % 7);
      if (wd === 0) {
        var n = diff(d, hf) / 7 + 1;
        if (n === 1) return { name: 'The Holy Family of Jesus, Mary and Joseph', color: 'white', prio: 6, season: 'Epiphany', cls: 'II Class', sunday: true };
        return { name: ordinal(n) + ' Sunday after Epiphany', color: 'green', prio: 6, season: 'Time after Epiphany', cls: 'II Class', sunday: true };
      }
      var ps = prevSun(d); if (ps < hf) return feria(dName + ' after the Epiphany', 'green', 12, 'Time after Epiphany');
      var nn = diff(ps, hf) / 7 + 1; var nm = nn === 1 ? 'the Holy Family' : 'the ' + ordinal(nn) + ' Sunday after Epiphany';
      return feria(dName + ' after ' + nm, 'green', 12, 'Time after Epiphany');
    }
    // ---- Septuagesima
    if (d < ash) {
      var nm2 = ['Septuagesima', 'Sexagesima', 'Quinquagesima'][Math.floor(diff(d, sept) / 7)];
      if (wd === 0) return { name: nm2 + ' Sunday', color: 'violet', prio: 6, season: 'Septuagesima', cls: 'II Class', sunday: true };
      return feria(dName + ' after ' + nm2 + ' Sunday', 'violet', 12, 'Septuagesima');
    }
    // ---- Lent, Holy Week
    if (t < 0) {
      if (t === -46) return { name: 'Ash Wednesday', color: 'violet', prio: 2, season: 'Lent', cls: 'I Class' };
      if (t === -7) return { name: 'Palm Sunday', color: 'violet', prio: 3, season: 'Holy Week', cls: 'I Class', sunday: true };
      if (t > -7) {
        var hw = { '-6': ['Holy Monday', 2], '-5': ['Holy Tuesday', 2], '-4': ['Holy Wednesday', 2], '-3': ['Maundy Thursday', 1], '-2': ['Good Friday', 1], '-1': ['Holy Saturday', 1] }[t];
        var col = t === -3 ? 'white' : t === -2 ? 'black' : t === -1 ? 'white' : 'violet';
        return { name: hw[0], color: col, prio: hw[1], season: 'Holy Week', cls: 'I Class' };
      }
      var w = Math.floor((diff(d, ash) + (dow(ash) === 3 ? 4 : 0)) / 7); // not used for names; compute below
      var L1 = add(E, -42), ln = Math.floor(diff(d, L1) / 7) + 1;
      if (wd === 0) {
        var sn = [null, '1st Sunday of Lent', '2nd Sunday of Lent', '3rd Sunday of Lent', '4th Sunday of Lent (Laetare)', 'Passion Sunday'][ln];
        return { name: sn, color: ln === 4 ? 'rose' : 'violet', prio: 3, season: ln === 5 ? 'Passiontide' : 'Lent', cls: 'I Class', sunday: true };
      }
      if (d < L1) return { name: dName + ' after Ash Wednesday', color: 'violet', prio: 7.5, season: 'Lent', cls: 'II Class' };
      var ps2 = prevSun(d), ln2 = diff(ps2, L1) / 7 + 1;
      var emb2 = ln2 === 1 && (wd === 3 || wd === 5 || wd === 6);
      var sname = ln2 === 5 ? 'Passion Sunday' : 'the ' + ordinal(ln2) + ' Sunday of Lent';
      return { name: (emb2 ? 'Ember ' + dName + ' of Lent' : dName + ' after ' + sname), color: 'violet', prio: emb2 ? 7.2 : 7.5, season: ln2 >= 5 ? 'Passiontide' : 'Lent', cls: 'II Class', ember: emb2 };
    }
    // ---- Eastertide
    if (t >= 0 && d < pent) {
      if (t === 0) return { name: 'Easter Sunday', color: 'white', prio: 1, season: 'Easter', cls: 'I Class', sunday: true };
      if (t < 7) return { name: dName + ' within the Octave of Easter', color: 'white', prio: 2, season: 'Easter', cls: 'I Class' };
      if (wd === 0) {
        var m = t / 7; var sn2 = m === 1 ? 'Low Sunday (Sunday in White)' : m === 2 ? '2nd Sunday after Easter (Good Shepherd)' : m === 3 ? '3rd Sunday after Easter' : m === 4 ? '4th Sunday after Easter' : m === 5 ? '5th Sunday after Easter (Rogation)' : 'Sunday after the Ascension';
        return { name: sn2, color: 'white', prio: m === 1 ? 3 : 6, season: 'Easter', cls: m === 1 ? 'I Class' : 'II Class', sunday: true };
      }
      if (t === 39) return { name: 'The Ascension of Our Lord', color: 'white', prio: 3, season: 'Easter', cls: 'I Class' };
      if (t >= 36 && t <= 38) return { name: 'Rogation ' + dName, color: 'violet', prio: 8.2, season: 'Easter', cls: 'III Class' };
      if (t > 40 && t < 49 && t !== 39) { if (t === 48 || t > 40) { /* vigil of Pentecost on Saturday */ if (t === 48) return { name: 'Vigil of Pentecost', color: 'red', prio: 1, season: 'Easter', cls: 'I Class' }; } }
      return feria(dName + ' in Eastertide', 'white', 12, 'Easter');
    }
    // ---- Pentecost and after
    var tp = diff(d, pent);
    if (tp === 0) return { name: 'Pentecost Sunday (Whitsunday)', color: 'red', prio: 1, season: 'Pentecost', cls: 'I Class', sunday: true };
    if (tp < 7) {
      if (tp === 3 || tp === 5 || tp === 6) return { name: 'Whitsun Ember ' + dName, color: 'red', prio: 7.2, season: 'Pentecost', cls: 'II Class', ember: true };
      return { name: dName + ' within the Octave of Pentecost', color: 'red', prio: tp <= 2 ? 4.2 : 7.4, season: 'Pentecost', cls: tp <= 2 ? 'I Class' : 'II Class' };
    }
    if (tp === 7) return { name: 'The Most Holy Trinity', color: 'white', prio: 3, season: 'Time after Pentecost', cls: 'I Class', sunday: true };
    if (tp === 11) return { name: 'Corpus Christi', color: 'white', prio: 3.5, season: 'Time after Pentecost', cls: 'I Class' };
    if (tp === 19) return { name: 'The Most Sacred Heart of Jesus', color: 'white', prio: 3.5, season: 'Time after Pentecost', cls: 'I Class' };
    // last Sunday of October: Christ the King
    var oct31 = U(y, 10, 31), ck = add(oct31, -dow(oct31));
    if (+d === +ck) return { name: 'Our Lord Jesus Christ, King', color: 'white', prio: 3.5, season: 'Time after Pentecost', cls: 'I Class', sunday: true };
    var sunLabel = function (s) { return diff(s, pent) / 7; };
    if (wd === 0) return { name: ordinal(sunLabel(d)) + ' Sunday after Pentecost' + (diff(adv, d) === 7 ? ' (Last Sunday — Mass of the 24th)' : ''), color: 'green', prio: 6, season: 'Time after Pentecost', cls: 'II Class', sunday: true };
    // September Ember days: Wed/Fri/Sat after the 3rd Sunday of September
    var s1 = U(y, 9, 1); var thirdSun = add(s1, ((7 - dow(s1)) % 7) + 14);
    var q = diff(d, thirdSun);
    if (q === 3 || q === 5 || q === 6) return { name: 'September Ember ' + dName, color: 'violet', prio: 7.2, season: 'Time after Pentecost', cls: 'II Class', ember: true };
    var ps3 = prevSun(d), n3 = ps3 < add(pent, 7) ? 1 : sunLabel(ps3);
    return feria(dName + ' after ' + (n3 === 1 && diff(ps3, pent) === 7 ? 'Trinity Sunday' : 'the ' + ordinal(n3) + ' Sunday after Pentecost'), 'green', 12, 'Time after Pentecost');
  }

  /* ------------------------------------------------------------ TEMPORAL — ORDINARY FORM */
  function ofDates(y) {
    var E = easter(y), jan6 = U(y, 1, 6);
    var epi = U(y, 1, 2); epi = add(epi, (7 - dow(epi)) % 7); // Sunday Jan 2-8 (US)
    var bap = (epi.getUTCDate() >= 7) ? add(epi, 1) : add(epi, 7);
    var sun2 = add(bap, (7 - dow(bap)) % 7 || 7); if (dow(bap) === 0) sun2 = add(bap, 7);
    return { E: E, epi: epi, bap: bap, sun2: sun2, ash: add(E, -46), pent: add(E, 49), adv: advent1(y) };
  }
  function ofTemporal(d) {
    var y = d.getUTCFullYear(), D = ofDates(y), E = D.E, t = diff(d, E), wd = dow(d), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    var dName = DOWN[wd], o = nthSuffix;
    var W = function (name, color, prio, season, extra) { var r = { name: name, color: color, prio: prio, season: season }; if (extra) for (var k in extra) r[k] = extra[k]; return r; };
    // Advent
    if (d >= D.adv && md <= 1224) {
      var k = diff(d, D.adv), wk = Math.floor(k / 7) + 1;
      if (wd === 0) return W(o(wk) + ' Sunday of Advent', wk === 3 ? 'rose' : 'violet', 1, 'Advent', { sunday: true });
      if (md >= 1217) return W(dName + ', December ' + d.getUTCDate() + ' (Advent)', 'violet', 9, 'Advent');
      return W(dName + ' of the ' + o(wk) + ' Week of Advent', 'violet', 13, 'Advent');
    }
    // Christmas Time (Dec 25 – Baptism)
    if (md >= 1225 || d <= D.bap) {
      if (md === 1225) return W('The Nativity of the Lord', 'white', 1, 'Christmas');
      var dec26 = md >= 1226;
      if (dec26 || md <= 101) {
        var hfSun = null; for (var x = 26; x <= 31; x++) { var c = U(md >= 1225 ? y : y - 1, 12, x); if (dow(c) === 0) hfSun = c; }
        var xm = U(md >= 1225 ? y : y - 1, 12, 25); var hf = hfSun || U(xm.getUTCFullYear(), 12, 30);
        if (+d === +hf) return W('The Holy Family of Jesus, Mary and Joseph', 'white', 5, 'Christmas', { sunday: wd === 0 });
        if (md >= 1229) return W(['Fifth', 'Sixth', 'Seventh'][md - 1229] + ' Day in the Octave of Christmas', 'white', 9, 'Christmas');
        if (md === 101) return W('Mary, the Holy Mother of God', 'white', 3, 'Christmas');
      }
      if (md === 101) return W('Mary, the Holy Mother of God', 'white', 3, 'Christmas');
      if (+d === +D.epi) return W('The Epiphany of the Lord', 'white', 1, 'Christmas', { sunday: true });
      if (+d === +D.bap) return W('The Baptism of the Lord', 'white', 5, 'Christmas', { sunday: wd === 0 });
      if (wd === 0 && md > 101) return W('2nd Sunday of Christmas', 'white', 6, 'Christmas', { sunday: true });
      if (d > D.epi) return W(dName + ' after Epiphany', 'white', 13, 'Christmas');
      return W(dName + ', ' + MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + ' (Christmas Time)', 'white', 13, 'Christmas');
    }
    // Ordinary Time I
    if (d < D.ash) {
      var ps = prevSun(d), wkn = ps < D.sun2 ? 1 : 2 + diff(ps, D.sun2) / 7;
      if (wd === 0) return W(o(wkn) + ' Sunday in Ordinary Time', 'green', 6, 'Ordinary Time', { sunday: true });
      return W(dName + ' of the ' + o(wkn) + ' Week in Ordinary Time', 'green', 13, 'Ordinary Time');
    }
    // Lent / Triduum
    if (t < 0) {
      if (t === -46) return W('Ash Wednesday', 'violet', 2, 'Lent');
      if (t === -7) return W('Palm Sunday of the Passion of the Lord', 'red', 1, 'Holy Week', { sunday: true });
      if (t > -7) {
        var nmv = { '-6': 'Monday of Holy Week', '-5': 'Tuesday of Holy Week', '-4': 'Wednesday of Holy Week', '-3': 'Holy Thursday (Evening Mass of the Lord’s Supper)', '-2': 'Good Friday of the Passion of the Lord', '-1': 'Holy Saturday' }[t];
        return W(nmv, t === -3 ? 'white' : t === -2 ? 'red' : 'violet', t >= -3 ? 1 : 2, 'Holy Week');
      }
      var L1 = add(E, -42);
      if (d < L1) return W(dName + ' after Ash Wednesday', 'violet', 9, 'Lent');
      var ln = Math.floor(diff(d, L1) / 7) + 1;
      if (wd === 0) return W(o(ln) + ' Sunday of Lent' + (ln === 4 ? ' (Laetare)' : ''), ln === 4 ? 'rose' : 'violet', 1, 'Lent', { sunday: true });
      return W(dName + ' of the ' + o(ln) + ' Week of Lent', 'violet', 9, 'Lent');
    }
    // Easter Time
    var pent = D.pent;
    if (d <= pent) {
      if (t === 0) return W('Easter Sunday of the Resurrection of the Lord', 'white', 1, 'Easter', { sunday: true });
      if (t < 7) return W(dName + ' within the Octave of Easter', 'white', 1, 'Easter');
      if (+d === +pent) return W('Pentecost Sunday', 'red', 1, 'Easter', { sunday: true });
      if (wd === 0) { var m = t / 7 + 1; var nm = t === 7 ? '2nd Sunday of Easter (Divine Mercy)' : t === 42 ? '7th Sunday of Easter' : o(m) + ' Sunday of Easter'; return W(nm, 'white', t === 42 ? 1 : 1, 'Easter', { sunday: true }); }
      if (t === 39) return W('The Ascension of the Lord', 'white', 1, 'Easter');
      return W(dName + ' of the ' + o(Math.floor(t / 7) + 1) + ' Week of Easter', 'white', 13, 'Easter');
    }
    // Ordinary Time II
    var tp = diff(d, pent);
    if (tp === 7) return W('The Most Holy Trinity', 'white', 3, 'Ordinary Time', { sunday: true });
    if (tp === 14) return W('The Most Holy Body and Blood of Christ (Corpus Christi)', 'white', 3, 'Ordinary Time', { sunday: true });
    if (tp === 19) return W('The Most Sacred Heart of Jesus', 'white', 3, 'Ordinary Time');
    if (tp === 20) return W('The Immaculate Heart of the Blessed Virgin Mary', 'white', 10, 'Ordinary Time', { immaculate: true });
    var ps2 = prevSun(d), w2 = 34 - diff(D.adv, add(ps2, 7)) / 7;
    if (diff(D.adv, d) === 7) return W('Our Lord Jesus Christ, King of the Universe', 'white', 3, 'Ordinary Time', { sunday: true });
    if (wd === 0) return W(o(w2) + ' Sunday in Ordinary Time', 'green', 6, 'Ordinary Time', { sunday: true });
    return W(dName + ' of the ' + o(w2) + ' Week in Ordinary Time', 'green', 13, 'Ordinary Time');
  }

  /* ------------------------------------------------------------ transfers of impeded fixed feasts */
  var xferCache = {};
  function transfers(y, form) {
    var ck = form + y; if (xferCache[ck]) return xferCache[ck];
    var out = {}, T = form === 'ef' ? efTemporal : ofTemporal, E = easter(y);
    var thresh = form === 'ef' ? 3.9 : 3;           // temporal day at or below this prio beats / impedes a fixed I-class feast
    var cand = DATA[form].list.filter(function (e) { return form === 'ef' ? (e.cls === 1 && !e.vigil && !(e.m === 11 && e.d === 2)) : e.rk === 'S'; });
    cand.forEach(function (e) {
      var d0 = U(y, e.m, e.d), t0 = T(d0);
      if (form === 'ef' && e.m === 12 && e.d === 8) return; // Immaculate Conception outranks Advent Sundays
      if (!(t0.prio <= thresh)) return;
      var target = null;
      if (form === 'ef') {
        var palm = add(E, -7);
        if (e.m === 3 && e.d === 25 && (d0 >= palm && d0 <= add(E, 7))) target = add(E, 8);
        else if (e.m === 3 && e.d === 19 && d0 >= palm && d0 < E) target = add(palm, -1);
      } else {
        var palm2 = add(E, -7);
        if (e.m === 3 && e.d === 25 && d0 >= palm2 && d0 <= add(E, 7)) target = add(E, 8);
        else if (e.m === 3 && e.d === 19 && d0 >= palm2 && d0 < E) target = add(palm2, -1);
      }
      if (!target) { var c = add(d0, 1); for (var i = 0; i < 20; i++, c = add(c, 1)) { if (T(c).prio > thresh && !out[ymd(c)]) { target = c; break; } } }
      if (target) out[ymd(target)] = { entry: e, from: ymd(d0) };
    });
    xferCache[ck] = out; return out;
  }

  /* ------------------------------------------------------------ main compute */
  function fixedFor(form, d, y) {
    var m = d.getUTCMonth() + 1, dd = d.getUTCDate(), leap = form === 'ef' && ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0);
    if (leap && m === 2) { if (dd === 24 || dd === 27) return []; if (dd === 25) dd = 24; else if (dd === 28) dd = 27; }
    var arr = (DATA[form].map[m * 100 + dd] || []).slice();
    if (form === 'ef' && m === 1 && dd === 2) { /* Holy Name is on Jan 2 unless a Sunday falls Jan 2-5 */ }
    return arr;
  }

  function compute(date, form) {
    form = form === 'ef' || form === 'tlm' ? 'ef' : 'of';
    var d = (date instanceof Date) ? U(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()) : date;
    var y = d.getUTCFullYear();
    var T = (form === 'ef' ? efTemporal : ofTemporal)(d);
    // Holy Name (EF): Sunday Jan 2-5, else Jan 2
    if (form === 'ef') {
      var md0 = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
      if (md0 === 102) { var hasSun = [2, 3, 4, 5].some(function (z) { return dow(U(y, 1, z)) === 0; }); if (hasSun) T = { name: 'Feria of Christmastide — ' + DOWN[dow(d)], color: 'white', prio: 12, season: 'Christmas', cls: 'IV Class' }; }
      if (md0 >= 103 && md0 <= 105 && dow(d) === 0) T.name = 'Most Holy Name of Jesus';
    }
    var cands = [], xf = transfers(y, form)[ymd(d)];
    var fx = fixedFor(form, d, y);
    // fixed entries that were transferred away
    var away = Object.keys(transfers(y, form)).map(function (k) { return transfers(y, form)[k]; }).filter(function (x) { return x.from === ymd(d); }).map(function (x) { return x.entry; });
    fx = fx.filter(function (e) { return away.indexOf(e) < 0; });
    if (xf) { var e0 = xf.entry; fx.push({ m: e0.m, d: e0.d, cls: e0.cls, rk: e0.rk, color: e0.color, name: e0.name + ' (transferred)', com: '', prio: form === 'ef' ? 4 : 3, label: e0.label, transferred: true }); }
    var main = null, also = [], opts = [];
    var all = [];
    all.push({ kind: 'temporal', prio: T.prio, name: T.name, color: T.color, label: T.cls || (T.sunday ? 'Sunday' : (T.immaculate ? 'Memorial' : (T.prio === 3 && T.season === 'Ordinary Time' || (T.prio <= 1 && /Christmas|Nativity|Epiphany|Ascension|Pentecost|Mary, the Holy/.test(T.name)) || /^Mary, the Holy Mother of God/.test(T.name) ? 'Solemnity' : (T.prio === 5 ? 'Feast of the Lord' : '')))), season: T.season, sunday: T.sunday });
    fx.forEach(function (e) { all.push({ kind: 'fixed', prio: e.prio, name: e.name, color: e.color, label: e.label, com: e.com, entry: e }); });
    // OF: optional memorials do not take the title (they are listed). EF cls 0 never takes the title.
    var win = all.filter(function (a) { return a.kind === 'temporal' || (form === 'ef' ? a.entry.cls > 0 : a.entry.rk !== 'O'); });
    win.sort(function (a, b) { return a.prio - b.prio || (a.kind === 'temporal' ? -1 : 1); });
    var w = win[0];
    // OF: memorials/optionals are dropped on Lent weekdays etc. (rank 9 beats memorial 10)
    all.forEach(function (a) {
      if (a === w) return;
      if (form === 'ef') { if (a.kind === 'fixed') { if (a.entry.cls === 0) also.push(a.name.replace(/^Commemoration of /, 'Commemoration: ')); else if (a.entry.cls <= 3 && w.prio <= 7.9 + 1) also.push(a.name); } }
      else if (a.kind === 'fixed') { if (a.entry.rk === 'O') opts.push(a.name); else also.push(a.name); }
    });
    if (form === 'ef' && w.kind === 'fixed' && w.com) also.unshift('Commemoration of ' + w.com);
    var r = { date: ymd(d), form: form, name: w.name, color: w.color, label: w.label || '', season: T.season, weekday: DOWN[dow(d)], also: also, optional: opts, temporal: T.name };
    if (form === 'ef' && w.kind === 'temporal' && T.prio >= 7 && fx.length) { /* a lower fixed feast on a privileged feria is commemorated */ }
    // EF: a feria with a commemoration-only day shows the commemoration
    if (form === 'ef' && w.kind === 'temporal') { fx.forEach(function (e) { if (e.cls === 0 && T.season !== 'Lent' && T.season !== 'Passiontide' && T.season !== 'Advent') { } }); }
    return r;
  }

  /* find feast days (both forms) for a saint name — used by the Saints page */
  var STOP = /\b(st|ss|saint|saints|blessed|bl|bd|pope|the|of|and|bishop|confessor|martyr|martyrs|virgin|doctor|abbot|apostle|priest|king|queen|our|lady|holy|feast)\b/g;
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.,'’()]/g, ' ').replace(STOP, ' ').replace(/\s+/g, ' ').trim(); };
  var ROLE = /^(priest|religious|deacon|confessor|widow|penitent|hermit|monk|emperor|duke|spouse|father|mother|parents|companions|evangelist|archangel|archangels|apostles|apostle|martyrs|martyr|virgin|virgins|bishops|bishop|doctor|abbot|pope|popes|king|queen|mary|jesus|lord|blessed|child|first|protomartyr|confessors|holy|day|within|octave|nativity|patron|universal|church)$/;
  var OVR = { peter: ['ss. peter and paul, apostles', 'chair of st. peter'], paul: ['ss. peter and paul, apostles', 'conversion of st. paul'] };
  var LOC = { hippo: 1, tours: 1, clairvaux: 1 };
  function feastsFor(name, limit) {
    var ov = OVR[String(name).toLowerCase().replace(/^(st\.?|saint)\s+/, '').trim()];
    if (ov) { var r0 = []; ['of', 'ef'].forEach(function (fm) { DATA[fm].list.forEach(function (e) { if (ov.some(function (k) { return e.name.toLowerCase().indexOf(k) >= 0; })) r0.push({ form: fm, m: e.m, d: e.d, date: MON[e.m - 1] + ' ' + e.d, name: e.name, color: e.color, label: e.label }); }); }); return r0; }
    name = String(name).replace(/lisieux/i, 'child jesus').replace(/\bof\s+calcutta\b/i, 'of calcutta');
    var parts = name.split(/\s+and\s+/i);
    var q = norm(name).split(' ').filter(function (w) { return w.length > 2 || /^[ivx]+$/.test(w); });
    if (!q.length) return [];
    var res = [];
    ['of', 'ef'].forEach(function (form) {
      var hits = [];
      DATA[form].list.forEach(function (e) {
        var words = norm(e.name).split(' ').filter(function (w) { return w.length > 2 || /^[ivx]+$/.test(w); });
        var ok = q.every(function (w) { return words.some(function (x) { return x === w || (w.length > 3 && x.indexOf(w) === 0 && x.length - w.length <= 1); }); });
        if (!ok) return;
        var extras = words.filter(function (x) { return !q.some(function (w) { return x.indexOf(w) === 0; }) && !ROLE.test(x); }).length;
        hits.push({ e: e, x: extras });
      });
      if (!hits.length) return;
      var min = Math.min.apply(null, hits.map(function (h) { return h.x; }));
      hits.filter(function (h) { return h.x === min; }).forEach(function (h) { var e = h.e; res.push({ form: form, m: e.m, d: e.d, date: MON[e.m - 1] + ' ' + e.d, name: e.name, color: e.color, label: e.label }); });
    });
    var lastw = q[q.length - 1];
    if (q.length > 1 && LOC[lastw]) { ['of', 'ef'].forEach(function (fm) { if (!res.some(function (x) { return x.form === fm; })) feastsFor(q.slice(0, -1).join(' '), 6).forEach(function (x) { if (x.form === fm) res.push(x); }); }); }
    if (parts.length > 1) { ['of', 'ef'].forEach(function (fm) { if (!res.some(function (x) { return x.form === fm; })) parts.forEach(function (p) { feastsFor(p, 6).forEach(function (x) { if (x.form === fm) res.push(x); }); }); }); }
    return res.slice(0, limit || 8);
  }

  var FE = { 'Advent': 'advent', 'Christmas': 'christmastide', 'Epiphany': 'christmastide', 'Time after Epiphany': 'timeafterepiphany', 'Septuagesima': 'septuagesima', 'Lent': 'lent', 'Passiontide': 'lent', 'Holy Week': 'lent', 'Easter': 'eastertide', 'Pentecost': 'eastertide', 'Time after Pentecost': 'timeafterpentecost' };
  function links(r, form, d, base) {
    base = base || '';
    var y = d.getUTCFullYear(), m = P2(d.getUTCMonth() + 1), dd = P2(d.getUTCDate()), out = [];
    var isSaint = !/feria|sunday|week|ember|octave|vigil|ordinary|lent|advent|easter|christmas/i.test(r.name) || /^(st|saint|bl|our lady|the (holy|most|immaculate|nativity|assumption|presentation|visitation|transfiguration|exaltation|dedication|solemnity)|all |the (annunciation|ascension|chair))/i.test(r.name);
    out.push(['Readings for this day', base + '#readings']);
    if (isSaint) out.push(['Read about it on this site', base + '#saint:' + encodeURIComponent(r.name.replace(/^The /, ''))]);
    out.push(['Prayers', base + '#prayers']);
    var fe = FE[r.season] || (form === 'of' && r.season === 'Ordinary Time' ? 'timeafterpentecost' : '');
    if (fe) out.push(['FishEaters: ' + r.season, 'https://www.fisheaters.com/customs.html#' + fe]);
    out.push(['New Advent', 'https://www.google.com/search?q=' + encodeURIComponent('site:newadvent.org ' + (isSaint ? r.name.replace(/^The /, '') : r.season))]);
    out.push([form === 'ef' ? 'Mass texts (Divinum Officium)' : 'Readings (USCCB)', form === 'ef' ? 'https://www.divinumofficium.com/cgi-bin/missa/missa.pl?date=' + m + '-' + dd + '-' + y : 'https://bible.usccb.org/bible/readings/' + m + dd + String(y).slice(2) + '.cfm']);
    return out;
  }
  var L = { links: links, easter: easter, advent1: advent1, compute: compute, feastsFor: feastsFor, ymd: ymd, MON: MON, DOWN: DOWN, DATA: DATA, U: U, add: add, ofDates: ofDates };
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.Liturgy = L;
})(typeof window !== 'undefined' ? window : this);
/*LITURGY_END*/
