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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9374551199195749, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/login"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_02_Получение_товара"], "isController": true}, {"data": [1.0, 500, 1500, "POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_07_Проверка_завершения"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_05_Очистка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "CHECK UC03 completion"], "isController": false}, {"data": [0.00684931506849315, 500, 1500, "PACE_before_main_transaction"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_03_Добавление_в_корзину"], "isController": true}, {"data": [1.0, 500, 1500, "GET /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "DELETE /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_06_Logout"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_01_Логин"], "isController": true}, {"data": [1.0, 500, 1500, "GET /catalog/api/v1/products/{productId}"], "isController": false}, {"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/logout"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_04_Проверка_корзины"], "isController": true}, {"data": [0.9988505747126437, 500, 1500, "_UC03_Добавление_товара_в_корзину"], "isController": true}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 3483, 0, 0.0, 249.70370370370358, 0, 1734, 41.0, 1706.0, 1717.0, 1725.0, 11.572235936726482, 6.6382038645138035, 3.573313046757415], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["POST /accountservice/accountrest/api/v1/login", 435, 0, 0.0, 44.17011494252874, 33, 220, 39.0, 58.0, 62.0, 69.63999999999999, 1.4587427314370796, 1.3700438115354692, 0.46582897771477055], "isController": false}, {"data": ["_UC03_02_Получение_товара", 435, 0, 0.0, 41.61379310344829, 37, 60, 42.0, 44.0, 45.0, 50.479999999999905, 1.4598099226804124, 1.9144798881819158, 0.5329826853119631], "isController": true}, {"data": ["POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}", 435, 0, 0.0, 105.24367816091949, 95, 175, 105.0, 111.0, 114.0, 126.19999999999993, 1.4595748107585764, 0.9062477194143582, 0.7310227226019355], "isController": false}, {"data": ["_UC03_07_Проверка_завершения", 435, 0, 0.0, 0.2643678160919541, 0, 46, 0.0, 1.0, 1.0, 1.0, 1.4603441040704994, 0.02994846307175829, 0.0], "isController": true}, {"data": ["_UC03_05_Очистка_корзины", 435, 0, 0.0, 11.822988505747126, 10, 26, 12.0, 13.0, 13.0, 16.0, 1.4601872396419018, 0.5146779762644047, 0.6587954147603111], "isController": true}, {"data": ["CHECK UC03 completion", 435, 0, 0.0, 0.2643678160919541, 0, 46, 0.0, 1.0, 1.0, 1.0, 1.4603441040704994, 0.02994846307175829, 0.0], "isController": false}, {"data": ["PACE_before_main_transaction", 438, 0, 0.0, 1701.9223744292249, 0, 1734, 1714.0, 1724.0, 1726.0, 1729.0, 1.4552510308028135, 0.008526861508610236, 0.0], "isController": false}, {"data": ["_UC03_03_Добавление_в_корзину", 435, 0, 0.0, 105.24367816091949, 95, 175, 105.0, 111.0, 114.0, 126.19999999999993, 1.4595748107585764, 0.9062477194143582, 0.7310227226019355], "isController": true}, {"data": ["GET /order/api/v1/carts/{userId}", 435, 0, 0.0, 47.422988505747114, 43, 91, 47.0, 50.0, 51.0, 55.639999999999986, 1.4599667060466117, 0.9749269859322979, 0.5360815248764902], "isController": false}, {"data": ["DELETE /order/api/v1/carts/{userId}", 435, 0, 0.0, 11.822988505747126, 10, 26, 12.0, 13.0, 13.0, 16.0, 1.4601872396419018, 0.5146779762644047, 0.6587954147603111], "isController": false}, {"data": ["_UC03_06_Logout", 435, 0, 0.0, 35.15402298850571, 31, 65, 34.0, 38.0, 43.19999999999999, 50.639999999999986, 1.4601186220508122, 0.9852948904659289, 0.6844306040863182], "isController": true}, {"data": ["_UC03_01_Логин", 435, 0, 0.0, 44.17011494252874, 33, 220, 39.0, 58.0, 62.0, 69.63999999999999, 1.4585226339242308, 1.3698370970621665, 0.4657586926691635], "isController": true}, {"data": ["GET /catalog/api/v1/products/{productId}", 435, 0, 0.0, 41.61379310344829, 37, 60, 42.0, 44.0, 45.0, 50.479999999999905, 1.4598148216508995, 1.914486312977586, 0.5329844739465003], "isController": false}, {"data": ["POST /accountservice/accountrest/api/v1/logout", 435, 0, 0.0, 35.15402298850571, 31, 65, 34.0, 38.0, 43.19999999999999, 50.639999999999986, 1.460123523093448, 0.9852981977124731, 0.6844329014500536], "isController": false}, {"data": ["_UC03_04_Проверка_корзины", 435, 0, 0.0, 47.422988505747114, 43, 91, 47.0, 50.0, 51.0, 55.639999999999986, 1.4599667060466117, 0.9749269859322979, 0.5360815248764902], "isController": true}, {"data": ["_UC03_Добавление_товара_в_корзину", 435, 0, 0.0, 285.6919540229885, 267, 519, 283.0, 297.0, 302.2, 332.28, 1.4574329078299326, 6.685407426835193, 3.6033510486816094], "isController": true}]}, function(index, item){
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
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 3483, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
