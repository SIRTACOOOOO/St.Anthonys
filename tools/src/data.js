/* ===== Data tables ===== */
const FEEDS = [
  { id:"fz", name:"Fr. Z's Blog", url:"https://wdtprs.com/feed/", site:"https://wdtprs.com" },
  { id:"gent", name:"The Catholic Gentleman", url:"https://catholicgentleman.com/feed/", site:"https://catholicgentleman.com" },
  { id:"cwr", name:"Catholic World Report", url:"https://www.catholicworldreport.com/feed/", site:"https://www.catholicworldreport.com" },
  { id:"cex", name:"Catholic Exchange", url:"https://catholicexchange.com/feed/", site:"https://catholicexchange.com" },
  { id:"aleteia", name:"Aleteia", url:"https://aleteia.org/feed/", site:"https://aleteia.org" },
  { id:"crisis", name:"Crisis Magazine", url:"https://crisismagazine.com/feed", site:"https://crisismagazine.com" },
  { id:"peter", name:"Where Peter Is", url:"https://wherepeteris.com/feed/", site:"https://wherepeteris.com" },
  { id:"strange", name:"Strange Notions", url:"https://strangenotions.com/feed/", site:"https://strangenotions.com" }
];

/* kind: "shopify" = we can try to list products; "link" = link-out card only */
const STORES = [
  { id:"sockreligious", name:"Sock Religious", site:"https://sockreligious.com", kind:"shopify", cat:"Apparel & socks", blurb:"Catholic socks and gifts." },
  { id:"justloveprints", name:"Just Love Prints", site:"https://justloveprints.com", kind:"shopify", cat:"Art & prints", blurb:"Catholic art prints." },
  { id:"littlerose", name:"Little Rose Shop", site:"https://littleroseshop.com", kind:"shopify", cat:"Gifts & family", blurb:"Catholic gifts and sacramentals for families." },
  { id:"catholiccompany", name:"The Catholic Company", site:"https://www.catholiccompany.com", kind:"link", cat:"Books & sacramentals", blurb:"Books, rosaries, gifts, devotion — and coffee." },
  { id:"familycrate", name:"Catholic Family Crate", site:"https://catholicfamilycrate.com", kind:"shopify", cat:"Family & kids", blurb:"Liturgical-year subscription crates." },
  { id:"icing", name:"Catholic Icing", site:"https://catholicicing.com", kind:"shopify", cat:"Family & kids", blurb:"Crafts, printables and books for Catholic kids." },
  { id:"joppa", name:"House of Joppa", site:"https://houseofjoppa.com", kind:"shopify", cat:"Gifts & family", blurb:"Catholic gifts and home goods." },
  { id:"beaheart", name:"Beaheart", site:"https://beaheart.com", kind:"shopify", cat:"Jewelry", blurb:"Catholic jewelry and gifts." },
  { id:"sevenweeks", name:"Seven Weeks Coffee", site:"https://sevenweekscoffee.com", kind:"shopify", cat:"Coffee", blurb:"Catholic coffee." },
  { id:"guadalupe", name:"Guadalupe Roastery", site:"https://guadaluperoastery.com", kind:"shopify", cat:"Coffee", blurb:"Catholic coffee." },
  { id:"gloriapatri", name:"Gloria Patri Coffee", site:"", kind:"find", q:"Gloria Patri Coffee", cat:"Coffee", blurb:"Catholic coffee. (Exact web address needed — see Settings › About.)" },
  { id:"ewtn", name:"EWTN Religious Catalogue", site:"https://www.ewtnreligiouscatalogue.com", kind:"shopify", cat:"Books & sacramentals", blurb:"Books, Bibles and sacramentals." },
  { id:"ascension", name:"Ascension", site:"https://ascensionpress.com", kind:"shopify", cat:"Books & Bibles", blurb:"Bibles, studies and formation." },
  { id:"tan", name:"TAN Books", site:"https://tanbooks.com", kind:"shopify", cat:"Books & Bibles", blurb:"Traditional Catholic books." },
  { id:"answers", name:"Catholic Answers Shop", site:"https://shop.catholic.com", kind:"shopify", cat:"Books & Bibles", blurb:"Apologetics and study resources." },
  { id:"proud", name:"Proud Catholic Company", site:"https://proudcatholiccompany.com", kind:"shopify", cat:"Apparel & socks", blurb:"Catholic apparel and gifts." },
  { id:"tothemax", name:"Catholic to the Max", site:"https://www.catholictothemax.com", kind:"link", cat:"Apparel & socks", blurb:"Catholic apparel and gifts." },
  { id:"gentshop", name:"Catholic Gentleman (store)", site:"https://catholicgentleman.com/shop/", kind:"link", cat:"Books & sacramentals", blurb:"Gifts and the Catholic Gentleman gift guide." },
  { id:"ignatius", name:"Ignatius Press", site:"https://ignatius.com", kind:"link", cat:"Books & Bibles", blurb:"Theology, saints and fiction." },
  { id:"sophia", name:"Sophia Institute Press", site:"https://sophiainstitute.com", kind:"link", cat:"Books & Bibles", blurb:"Catholic books and Bibles." },
  { id:"catholicshop", name:"CatholicShop.com", site:"https://catholicshop.com", kind:"link", cat:"Books & sacramentals", blurb:"Medals, crucifixes and gifts." },
  { id:"aquinas", name:"Aquinas and More", site:"https://www.aquinasandmore.com", kind:"link", cat:"Books & sacramentals", blurb:"Books, statues and sacramentals." },
  { id:"supply", name:"Catholic Supply", site:"https://www.catholicsupply.com", kind:"link", cat:"Books & sacramentals", blurb:"Church and home supplies." }
];
const SECTIONS = [
  ["Bibles & Books", /\b(bible|missal|lectionary|testament|psalter|book|study|catechism|novel|guide|journal|devotional)\b/i],
  ["Rosaries & Prayer", /\b(rosary|rosaries|chaplet|prayer|novena|holy card|devotion)\b/i],
  ["Crucifixes & Medals", /\b(crucifix|cross|medal|scapular|pendant|necklace|bracelet|ring|jewelry|earring)\b/i],
  ["Statues & Art", /\b(statue|icon|figurine|nativity|framed|print|poster|plaque|art|canvas|holy water)\b/i],
  ["Home & Candles", /\b(candle|wreath|decor|wall|ornament|advent|mug|blanket|sign)\b/i],
  ["Apparel & Socks", /\b(shirt|tee|hoodie|sweatshirt|hat|cap|apparel|jacket|sock|socks|tote)\b/i],
  ["Coffee & Food", /\b(coffee|roast|espresso|tea|blend|icing|cookie|chocolate)\b/i],
  ["Kids & Family", /\b(kid|child|children|family|crate|coloring|craft|puzzle|toy|activity)\b/i]
];

const QUOTES = [
  ["You have made us for yourself, O Lord, and our heart is restless until it rests in you.","St. Augustine","Confessions I.1"],
  ["Late have I loved you, O Beauty so ancient and so new.","St. Augustine","Confessions X.27"],
  ["Love, and do what you will.","St. Augustine","Homilies on 1 John 7.8"],
  ["Let nothing be preferred to the love of Christ.","St. Benedict","Rule of St. Benedict, ch. 4"],
  ["Listen carefully, my child, to the master’s instructions, and attend to them with the ear of your heart.","St. Benedict","Rule of St. Benedict, Prologue"],
  ["Grace does not destroy nature, but perfects it.","St. Thomas Aquinas","Summa Theologiae I, q.1, a.8, ad 2"],
  ["Three things are necessary for the salvation of man: to know what he ought to believe; to know what he ought to desire; and to know what he ought to do.","St. Thomas Aquinas","Exposition of the Apostles’ Creed"],
  ["Praised be you, my Lord, with all your creatures.","St. Francis of Assisi","Canticle of the Creatures"],
  ["I know now that my vocation is love!","St. Thérèse of Lisieux","Story of a Soul"],
  ["Let nothing disturb you, let nothing frighten you; all things are passing; God never changes.","St. Teresa of Ávila","Attributed (her bookmark)"],
  ["Be not afraid!","St. John Paul II","Homily, 22 October 1978"],
  ["Freedom consists not in doing what we like, but in having the right to do what we ought.","St. John Paul II","Homily, Baltimore, 1995"],
  ["Not all of us can do great things. But we can do small things with great love.","St. Teresa of Calcutta","Attributed"],
  ["The glory of God is man fully alive.","St. Irenaeus","Against Heresies IV.20.7"],
  ["Ignorance of Scripture is ignorance of Christ.","St. Jerome","Commentary on Isaiah, Prologue"],
  ["To be always close to Jesus: that is my life plan.","Bl. Carlo Acutis","Attributed"],
  ["Pray, hope, and don’t worry.","St. Padre Pio","Attributed"],
  ["I die the king’s good servant, and God’s first.","St. Thomas More","Reported words at his execution, 1535"],
  ["Jesus, I trust in You.","St. Faustina Kowalska","Diary"],
  ["Gaze upon Him, consider Him, contemplate Him, as you desire to imitate Him.","St. Clare of Assisi","Letter to Agnes of Prague"],
  ["To restore all things in Christ.","St. Pius X","Motto, E Supremi (1903)"],
  ["Man proposes, but God disposes.","Thomas à Kempis","The Imitation of Christ I.19"],
  ["Being Christian is not the result of an ethical choice or a lofty idea, but the encounter with an event, a person, which gives life a new horizon and a decisive direction.","Pope Benedict XVI","Deus Caritas Est, 1"],
  ["The joy of the Gospel fills the hearts and lives of all who encounter Jesus.","Pope Francis","Evangelii Gaudium, 1"],
  ["Lead, kindly Light, amid the encircling gloom, lead Thou me on.","St. John Henry Newman","Lead, Kindly Light (1833)"],
  ["To live is to change, and to be perfect is to have changed often.","St. John Henry Newman","Essay on the Development of Christian Doctrine"],
  ["The Christian ideal has not been tried and found wanting. It has been found difficult; and left untried.","G. K. Chesterton","What’s Wrong with the World"],
  ["Tradition means giving a vote to most obscure of all classes, our ancestors. It is the democracy of the dead.","G. K. Chesterton","Orthodoxy, ch. 4"],
  ["A dead thing can go with the stream, but only a living thing can go against it.","G. K. Chesterton","The Everlasting Man"],
  ["I am the man who with the utmost daring discovered what had been discovered before.","G. K. Chesterton","Orthodoxy, ch. 1"],
  ["I put before you the one great thing to love on earth: the Blessed Sacrament.","J. R. R. Tolkien","Letter 43, to Michael Tolkien (1941)"],
  ["The truth does not change according to our ability to stomach it.","Flannery O’Connor","The Habit of Being (letters)"],
  ["Don’t call me a saint. I don’t want to be dismissed that easily.","Dorothy Day","Attributed"],
  ["The heart has its reasons which reason knows nothing of.","Blaise Pascal","Pensées"],
  ["In His will is our peace.","Dante Alighieri","Paradiso III"],
  ["There are not one hundred people in the United States who hate the Catholic Church, but there are millions who hate what they wrongly believe to be the Catholic Church.","Ven. Fulton J. Sheen","Radio Replies (introduction)"]
];

/* Built-in saint directory (names + patronage). Feast days are computed from the calendar tables. */
const SAINTS = [
  ["Anthony of Padua","lost things, the poor"],["Francis of Assisi","animals, ecology"],["Thérèse of Lisieux","missions, florists"],["Thomas Aquinas","students, theologians"],
  ["Teresa of Ávila","headache sufferers, Spain"],["Joseph","fathers, workers, the universal Church"],["Augustine of Hippo","theologians, printers"],["Benedict","Europe, students"],
  ["Catherine of Siena","Italy, nurses"],["Ignatius of Loyola","soldiers, retreats"],["Michael the Archangel","police, soldiers"],["Gabriel the Archangel","messengers, communications"],
  ["Raphael the Archangel","travelers, healing"],["Patrick","Ireland, engineers"],["Nicholas","children, sailors"],["Lucy","eyes, the blind"],["Agnes","girls, chastity"],["Cecilia","musicians"],
  ["Monica","mothers, patience"],["Rita of Cascia","impossible causes"],["Jude","hopeless causes"],["Peter","the Church, fishermen"],["Paul","missionaries, theologians"],["Andrew","fishermen, Scotland"],
  ["John Vianney","parish priests"],["Pius X","first communicants"],["Padre Pio","those in pain, civil defense volunteers"],["Dominic","astronomers, the Dominicans"],["Clare","television, eye disease"],
  ["Bernard of Clairvaux","beekeepers"],["Philip Neri","joy, humor"],["Francis de Sales","writers, journalists"],["John Bosco","youth, apprentices"],["Vincent de Paul","charities"],["Elizabeth of Hungary","the poor, bakers"],
  ["Thomas More","lawyers, statesmen"],["John Fisher","bishops"],["Maximilian Kolbe","prisoners, families"],["Edith Stein","Europe, converts"],["Faustina","Divine Mercy"],["John Paul II","World Youth Day"],
  ["Ambrose","bees, beekeepers"],["Jerome","librarians, translators"],["Gregory the Great","musicians, popes"],["Cyril and Methodius","Europe, Slavic peoples"],["Martin of Tours","soldiers"],["Valentine","engaged couples"],
  ["Lawrence","cooks, deacons"],["Christopher","travelers"],["George","soldiers, England"],["Sebastian","athletes"],["Barbara","miners"],["Blaise","throat ailments"],["Joan of Arc","France, soldiers"],
  ["Louis","France, kings"],["Isidore","farmers"],["Ann","mothers, grandmothers"],["Joachim and Anne","grandparents"],["Mary Magdalene","penitents"],["Juan Diego","indigenous peoples"],["Kateri Tekakwitha","ecology, the environment"],
  ["Teresa of Calcutta","the poor"],["Bonaventure","bowel disorders"],["Albert the Great","scientists"],["Luke","physicians, artists"],["Matthew","accountants"],["Mark","notaries"],["Stephen","deacons"],["Cajetan","job seekers"],["Camillus de Lellis","nurses, hospitals"],["Aloysius Gonzaga","youth"],["Gerard Majella","expectant mothers"],["Charles Borromeo","seminarians"]
];

const PRAYERS = [
  { id:"cross", t:"Sign of the Cross", en:"In the name of the Father, and of the Son, and of the Holy Spirit. Amen.", la:"In nómine Patris, et Fílii, et Spíritus Sancti. Amen.", tags:"basic" },
  { id:"our-father", t:"Our Father (Pater Noster)", en:"Our Father, who art in heaven, hallowed be thy name; thy kingdom come; thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.", la:"Pater noster, qui es in cælis, sanctificétur nomen tuum; advéniat regnum tuum; fiat volúntas tua, sicut in cælo, et in terra. Panem nostrum quotidiánum da nobis hódie; et dimítte nobis débita nostra, sicut et nos dimíttimus debitóribus nostris; et ne nos indúcas in tentatiónem; sed líbera nos a malo. Amen.", tags:"basic lord" },
  { id:"hail-mary", t:"Hail Mary (Ave Maria)", en:"Hail Mary, full of grace, the Lord is with thee; blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.", la:"Ave María, grátia plena, Dóminus tecum; benedícta tu in muliéribus, et benedíctus fructus ventris tui, Iesus. Sancta María, Mater Dei, ora pro nobis peccatóribus, nunc et in hora mortis nostræ. Amen.", tags:"basic mary rosary" },
  { id:"glory-be", t:"Glory Be (Gloria Patri)", en:"Glory be to the Father, and to the Son, and to the Holy Spirit. As it was in the beginning, is now, and ever shall be, world without end. Amen.", la:"Glória Patri, et Fílio, et Spirítui Sancto. Sicut erat in princípio, et nunc, et semper, et in sǽcula sæculórum. Amen.", tags:"basic rosary" },
  { id:"fatima", t:"Fatima Prayer (O My Jesus)", en:"O my Jesus, forgive us our sins, save us from the fires of hell, lead all souls to heaven, especially those who are most in need of thy mercy.", tags:"rosary" },
  { id:"apostles", t:"Apostles’ Creed", en:"I believe in God, the Father almighty, Creator of heaven and earth; and in Jesus Christ, his only Son, our Lord; who was conceived by the Holy Spirit, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died and was buried; he descended into hell; on the third day he rose again from the dead; he ascended into heaven, and is seated at the right hand of God the Father almighty; from there he will come to judge the living and the dead. I believe in the Holy Spirit, the holy Catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and life everlasting. Amen.", la:"Credo in Deum Patrem omnipoténtem, Creatórem cæli et terræ. Et in Iesum Christum, Fílium eius únicum, Dóminum nostrum: qui concéptus est de Spíritu Sancto, natus ex María Vírgine, passus sub Póntio Piláto, crucifíxus, mórtuus, et sepúltus: descéndit ad ínferos; tértia die resurréxit a mórtuis; ascéndit ad cælos; sedet ad déxteram Dei Patris omnipoténtis; inde ventúrus est iudicáre vivos et mórtuos. Credo in Spíritum Sanctum, sanctam Ecclésiam cathólicam, sanctórum communiónem, remissiónem peccatórum, carnis resurrectiónem, vitam ætérnam. Amen.", tags:"creed basic" },
  { id:"nicene", t:"Nicene Creed", en:"I believe in one God, the Father almighty, maker of heaven and earth, of all things visible and invisible. And in one Lord Jesus Christ, the only-begotten Son of God, born of the Father before all ages. God from God, Light from Light, true God from true God, begotten, not made, consubstantial with the Father; through him all things were made. For us men and for our salvation he came down from heaven, and by the Holy Spirit was incarnate of the Virgin Mary, and became man. For our sake he was crucified under Pontius Pilate, he suffered death and was buried, and rose again on the third day in accordance with the Scriptures. He ascended into heaven and is seated at the right hand of the Father. He will come again in glory to judge the living and the dead and his kingdom will have no end. And in the Holy Spirit, the Lord, the giver of life, who proceeds from the Father and the Son, who with the Father and the Son is adored and glorified, who has spoken through the prophets. And one holy, catholic and apostolic Church. I confess one Baptism for the forgiveness of sins and I look forward to the resurrection of the dead and the life of the world to come. Amen.", tags:"creed" },
  { id:"contrition", t:"Act of Contrition", en:"O my God, I am heartily sorry for having offended Thee, and I detest all my sins because of Thy just punishments, but most of all because they offend Thee, my God, who art all good and deserving of all my love. I firmly resolve, with the help of Thy grace, to sin no more and to avoid the near occasions of sin. Amen.", tags:"confession" },
  { id:"memorare", t:"The Memorare", en:"Remember, O most gracious Virgin Mary, that never was it known that anyone who fled to thy protection, implored thy help, or sought thy intercession, was left unaided. Inspired by this confidence, I fly unto thee, O Virgin of virgins, my Mother; to thee do I come, before thee I stand, sinful and sorrowful. O Mother of the Word Incarnate, despise not my petitions, but in thy mercy hear and answer me. Amen.", la:"Memoráre, o piíssima Virgo María, non esse audítum a sǽculo, quemquam ad tua curréntem præsídia, tua implorántem auxília, tua peténtem suffrágia, esse derelíctum. Ego tali animátus confidéntia, ad te, Virgo Vírginum, Mater, curro, ad te vénio, coram te gemens peccátor assísto. Noli, Mater Verbi, verba mea despícere; sed audi propítia et exáudi. Amen.", tags:"mary" },
  { id:"salve", t:"Hail, Holy Queen (Salve Regina)", en:"Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope. To thee do we cry, poor banished children of Eve; to thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious Advocate, thine eyes of mercy toward us, and after this our exile, show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary.", la:"Salve, Regína, Mater misericórdiæ, vita, dulcédo, et spes nostra, salve. Ad te clamámus, éxsules fílii Evæ. Ad te suspirámus, geméntes et flentes in hac lacrimárum valle. Eia ergo, advocáta nostra, illos tuos misericórdes óculos ad nos convérte. Et Iesum, benedíctum fructum ventris tui, nobis post hoc exsílium osténde. O clemens, O pia, O dulcis Virgo María.", tags:"mary rosary" },
  { id:"angelus", t:"The Angelus", en:"V. The Angel of the Lord declared unto Mary.\nR. And she conceived of the Holy Spirit.\nHail Mary…\nV. Behold the handmaid of the Lord.\nR. Be it done unto me according to thy word.\nHail Mary…\nV. And the Word was made flesh.\nR. And dwelt among us.\nHail Mary…\nV. Pray for us, O holy Mother of God.\nR. That we may be made worthy of the promises of Christ.\n\nLet us pray. Pour forth, we beseech thee, O Lord, thy grace into our hearts; that we, to whom the incarnation of Christ thy Son was made known by the message of an angel, may by his passion and cross be brought to the glory of his resurrection. Through the same Christ our Lord. Amen.", tags:"mary daily" },
  { id:"regina-caeli", t:"Regina Caeli (Eastertide)", en:"Queen of heaven, rejoice, alleluia; for he whom thou didst merit to bear, alleluia, has risen as he said, alleluia. Pray for us to God, alleluia.\nV. Rejoice and be glad, O Virgin Mary, alleluia.\nR. For the Lord is truly risen, alleluia.", tags:"mary easter" },
  { id:"michael", t:"Prayer to St. Michael the Archangel", en:"St. Michael the Archangel, defend us in battle. Be our protection against the wickedness and snares of the devil. May God rebuke him, we humbly pray; and do thou, O Prince of the heavenly host, by the power of God, cast into hell Satan and all the evil spirits who prowl about the world seeking the ruin of souls. Amen.", tags:"saints protection" },
  { id:"guardian", t:"Prayer to the Guardian Angel", en:"Angel of God, my guardian dear, to whom God’s love commits me here, ever this day be at my side, to light and guard, to rule and guide. Amen.", la:"Ángele Dei, qui custos es mei, me tibi commíssum pietáte supérna; illúmina, custódi, rege, et gubérna. Amen.", tags:"saints protection children" },
  { id:"anima", t:"Anima Christi", en:"Soul of Christ, sanctify me. Body of Christ, save me. Blood of Christ, inebriate me. Water from the side of Christ, wash me. Passion of Christ, strengthen me. O good Jesus, hear me. Within thy wounds hide me. Suffer me not to be separated from thee. From the malicious enemy defend me. In the hour of my death call me, and bid me come unto thee, that with thy saints I may praise thee for ever and ever. Amen.", tags:"eucharist" },
  { id:"come-spirit", t:"Come, Holy Spirit", en:"V. Come, Holy Spirit, fill the hearts of thy faithful, and kindle in them the fire of thy love.\nR. Send forth thy Spirit and they shall be created.\nV. And thou shalt renew the face of the earth.\n\nLet us pray. O God, who didst instruct the hearts of the faithful by the light of the Holy Spirit, grant us in the same Spirit to be truly wise and ever to rejoice in his consolation. Through Christ our Lord. Amen.", la:"Veni, Sancte Spíritus, reple tuórum corda fidélium, et tui amóris in eis ignem accénde. V. Emítte Spíritum tuum et creabúntur. R. Et renovábis fáciem terræ.", tags:"spirit" },
  { id:"grace-before", t:"Grace before Meals", en:"Bless us, O Lord, and these thy gifts which we are about to receive from thy bounty, through Christ our Lord. Amen.", la:"Benedic, Dómine, nos et hæc tua dona, quæ de tua largitáte sumus sumpturi. Per Christum Dóminum nostrum. Amen.", tags:"daily meals" },
  { id:"grace-after", t:"Grace after Meals", en:"We give thee thanks, almighty God, for all thy benefits, who livest and reignest world without end. Amen. May the souls of the faithful departed, through the mercy of God, rest in peace. Amen.", tags:"daily meals" },
  { id:"eternal-rest", t:"Eternal Rest", en:"Eternal rest grant unto them, O Lord, and let perpetual light shine upon them. May they rest in peace. Amen.", la:"Réquiem ætérnam dona eis, Dómine, et lux perpétua lúceat eis. Requiéscant in pace. Amen.", tags:"dead" },
  { id:"faith-hope-charity", t:"Acts of Faith, Hope and Charity", en:"O my God, I firmly believe that thou art one God in three divine Persons, Father, Son and Holy Spirit; I believe that thy divine Son became man and died for our sins, and that he will come to judge the living and the dead. I believe these and all the truths which the holy Catholic Church teaches, because thou hast revealed them, who canst neither deceive nor be deceived.\n\nO my God, relying on thy almighty power and infinite mercy and promises, I hope to obtain pardon of my sins, the help of thy grace, and life everlasting, through the merits of Jesus Christ, my Lord and Redeemer.\n\nO my God, I love thee above all things, with my whole heart and soul, because thou art all-good and worthy of all my love. I love my neighbor as myself for the love of thee. I forgive all who have injured me, and ask pardon of all whom I have injured.", tags:"virtues" },
  { id:"sub-tuum", t:"Sub Tuum Praesidium", en:"We fly to thy patronage, O holy Mother of God; despise not our petitions in our necessities, but deliver us always from all dangers, O glorious and blessed Virgin.", la:"Sub tuum præsídium confúgimus, Sancta Dei Génetrix; nostras deprecatiónes ne despícias in necessitátibus nostris, sed a perículis cunctis líbera nos semper, Virgo gloriósa et benedícta.", tags:"mary" },
  { id:"st-francis", t:"Peace Prayer (attributed to St. Francis)", en:"Lord, make me an instrument of your peace: where there is hatred, let me sow love; where there is injury, pardon; where there is doubt, faith; where there is despair, hope; where there is darkness, light; and where there is sadness, joy. O Divine Master, grant that I may not so much seek to be consoled as to console; to be understood as to understand; to be loved as to love. For it is in giving that we receive; it is in pardoning that we are pardoned; and it is in dying that we are born to eternal life.", tags:"saints peace" }
];

const TLM_HOURS = "";
