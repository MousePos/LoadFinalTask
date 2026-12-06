/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 100.0, "KoPercent": 0.0};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9289986630075294, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/login"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_02_Получение_товара"], "isController": true}, {"data": [0.7223159078133783, 500, 1500, "POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_07_Проверка_завершения"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_05_Очистка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "CHECK UC03 completion"], "isController": false}, {"data": [0.9997191011235955, 500, 1500, "PACE_before_main_transaction"], "isController": false}, {"data": [0.7223159078133783, 500, 1500, "_UC03_03_Добавление_в_корзину"], "isController": true}, {"data": [1.0, 500, 1500, "GET /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "DELETE /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_06_Logout"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_01_Логин"], "isController": true}, {"data": [1.0, 500, 1500, "GET /catalog/api/v1/products/{productId}"], "isController": false}, {"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/logout"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_04_Проверка_корзины"], "isController": true}, {"data": [0.4216292134831461, 500, 1500, "_UC03_Добавление_товара_в_корзину"], "isController": true}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 14227, 0, 0.0, 161.62725803050526, 0, 1601, 116.0, 455.0, 545.0, 721.7199999999993, 47.40010728076575, 27.441267320679536, 14.679678702227575], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["POST /accountservice/accountrest/api/v1/login", 1780, 0, 0.0, 121.25168539325816, 35, 247, 120.0, 153.0, 163.0, 193.0, 5.956843007067895, 5.594802173411063, 1.9022340462023455], "isController": false}, {"data": ["_UC03_02_Получение_товара", 1780, 0, 0.0, 209.38651685393265, 41, 419, 205.0, 279.0, 298.0, 341.19000000000005, 5.955547525603836, 7.8112975983752735, 2.1743930381155043], "isController": true}, {"data": ["POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}", 1779, 0, 0.0, 532.5019673974141, 105, 920, 514.0, 707.0, 743.0, 812.8000000000002, 5.950071574778921, 3.8345465317587997, 2.9800690422776164], "isController": false}, {"data": ["_UC03_07_Проверка_завершения", 1772, 0, 0.0, 0.19582392776523708, 0, 31, 0.0, 1.0, 1.0, 1.0, 5.940248873632267, 0.12182151010378675, 0.0], "isController": true}, {"data": ["_UC03_05_Очистка_корзины", 1773, 0, 0.0, 57.776085730400496, 10, 179, 53.0, 89.0, 98.0, 118.0, 5.939081703407686, 2.0932021873356534, 2.6795466279046396], "isController": true}, {"data": ["CHECK UC03 completion", 1772, 0, 0.0, 0.19582392776523708, 0, 31, 0.0, 1.0, 1.0, 1.0, 5.940248873632267, 0.12182151010378675, 0.0], "isController": false}, {"data": ["PACE_before_main_transaction", 1780, 0, 0.0, 13.600000000000017, 0, 807, 0.0, 1.0, 1.0, 410.57000000000016, 5.939153703963218, 0.03479972873415947, 0.0], "isController": false}, {"data": ["_UC03_03_Добавление_в_корзину", 1779, 0, 0.0, 532.5019673974141, 105, 920, 514.0, 707.0, 743.0, 812.8000000000002, 5.950071574778921, 3.8345465317587997, 2.9800690422776164], "isController": true}, {"data": ["GET /order/api/v1/carts/{userId}", 1774, 0, 0.0, 238.6589627959413, 46, 454, 232.0, 322.0, 346.0, 382.5, 5.93769768617226, 3.9669613585244785, 2.1802483691413768], "isController": false}, {"data": ["DELETE /order/api/v1/carts/{userId}", 1773, 0, 0.0, 57.776085730400496, 10, 179, 53.0, 89.0, 98.0, 118.0, 5.939081703407686, 2.0932021873356534, 2.6795466279046396], "isController": false}, {"data": ["_UC03_06_Logout", 1773, 0, 0.0, 114.74111675126899, 33, 235, 114.0, 145.0, 154.0, 172.0, 5.937768966198589, 4.006454953289886, 2.7833292029055885], "isController": true}, {"data": ["_UC03_01_Логин", 1780, 0, 0.0, 121.25168539325816, 35, 247, 120.0, 153.0, 163.0, 193.0, 5.953017979452055, 5.591209620645602, 1.9010125774226778], "isController": true}, {"data": ["GET /catalog/api/v1/products/{productId}", 1780, 0, 0.0, 209.38651685393265, 41, 419, 205.0, 279.0, 298.0, 341.19000000000005, 5.955567451820128, 7.811323733605461, 2.1744003132528107], "isController": false}, {"data": ["POST /accountservice/accountrest/api/v1/logout", 1773, 0, 0.0, 114.74111675126899, 33, 235, 114.0, 145.0, 154.0, 172.0, 5.937768966198589, 4.006454953289886, 2.7833292029055885], "isController": false}, {"data": ["_UC03_04_Проверка_корзины", 1774, 0, 0.0, 238.6589627959413, 46, 454, 232.0, 322.0, 346.0, 382.5, 5.93769768617226, 3.9669613585244785, 2.1802483691413768], "isController": true}, {"data": ["_UC03_Добавление_товара_в_корзину", 1780, 0, 0.0, 1272.7376404494378, 282, 1921, 1251.0, 1607.0, 1688.9499999999998, 1814.5700000000002, 5.946435312471813, 27.379306859238188, 14.671391721635002], "isController": true}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": []}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 14227, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
